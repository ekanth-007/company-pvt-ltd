package com.friendship.modules.payments.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.DuplicateResourceException;
import com.friendship.modules.payments.entity.PaymentIdempotencyRecord;
import com.friendship.modules.payments.repository.PaymentIdempotencyRepository;
import com.friendship.util.HashUtils;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.function.Supplier;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Atomic idempotency guard for payment, transfer, refund, and billing mutation APIs.
 * Enforces payload-hash consistency and safely replays completed responses without re-execution.
 */
@Service
public class PaymentIdempotencyService {

    private static final int MAX_KEY_LENGTH = 120;

    private final PaymentIdempotencyRepository repository;
    private final ObjectMapper objectMapper;
    private final TransactionTemplate requiresNewTx;

    public PaymentIdempotencyService(
            PaymentIdempotencyRepository repository,
            ObjectMapper objectMapper,
            PlatformTransactionManager txManager
    ) {
        this.repository = repository;
        this.objectMapper = objectMapper;
        this.requiresNewTx = new TransactionTemplate(txManager);
        this.requiresNewTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    public static String extractKey(HttpServletRequest request) {
        if (request == null) {
            return null;
        }
        String raw = request.getHeader("X-Idempotency-Key");
        if (raw == null || raw.isBlank()) {
            raw = request.getHeader("Idempotency-Key");
        }
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String trimmed = raw.trim();
        return trimmed.length() > MAX_KEY_LENGTH ? trimmed.substring(0, MAX_KEY_LENGTH) : trimmed;
    }

    public <T> T executeIdempotent(
            String scope,
            String rawKey,
            Object canonicalPayload,
            Long actorUserId,
            int successStatus,
            Class<T> responseType,
            Supplier<T> action
    ) {
        if (rawKey == null || rawKey.isBlank()) {
            return action.get();
        }
        return executeIdempotentInternal(
                scope, rawKey, canonicalPayload, actorUserId, successStatus,
                json -> deserialize(json, responseType), action);
    }

    public <T> T executeIdempotent(
            String scope,
            String rawKey,
            Object canonicalPayload,
            Long actorUserId,
            int successStatus,
            TypeReference<T> responseType,
            Supplier<T> action
    ) {
        if (rawKey == null || rawKey.isBlank()) {
            return action.get();
        }
        return executeIdempotentInternal(
                scope, rawKey, canonicalPayload, actorUserId, successStatus,
                json -> deserialize(json, responseType), action);
    }

    private <T> T executeIdempotentInternal(
            String scope,
            String rawKey,
            Object canonicalPayload,
            Long actorUserId,
            int successStatus,
            java.util.function.Function<String, T> deserializer,
            Supplier<T> action
    ) {
        String normalizedKey = rawKey.trim();
        if (normalizedKey.length() > MAX_KEY_LENGTH) {
            throw new BusinessRuleException("INVALID_IDEMPOTENCY_KEY", "Idempotency key exceeds 120 characters.");
        }
        String requestHash = computeHash(canonicalPayload);

        ClaimOutcome claim = tryClaimOrInspect(scope, normalizedKey, requestHash, actorUserId);
        if (claim.cachedJson() != null) {
            return deserializer.apply(claim.cachedJson());
        }

        try {
            T result = action.get();
            String json = serialize(result);
            markCompleted(claim.recordId(), successStatus, json);
            return result;
        } catch (RuntimeException | Error ex) {
            deleteClaimSafely(claim.recordId());
            throw ex;
        }
    }

    private ClaimOutcome tryClaimOrInspect(String scope, String key, String requestHash, Long actorUserId) {
        try {
            Long id = requiresNewTx.execute(status -> {
                PaymentIdempotencyRecord rec = new PaymentIdempotencyRecord();
                rec.setScope(scope);
                rec.setIdempotencyKey(key);
                rec.setRequestHash(requestHash);
                rec.setActorUserId(actorUserId);
                rec.setStatus("IN_PROGRESS");
                rec.setCreatedAt(Instant.now());
                rec.setUpdatedAt(Instant.now());
                return repository.saveAndFlush(rec).getId();
            });
            return new ClaimOutcome(Claim.CLAIMED, id, null);
        } catch (DataIntegrityViolationException ex) {
            PaymentIdempotencyRecord existing = findAndAwaitCompletion(scope, key, requestHash);
            return new ClaimOutcome(Claim.DUPLICATE_COMPLETED, existing.getId(), existing.getResponseBody());
        }
    }

    private PaymentIdempotencyRecord findAndAwaitCompletion(String scope, String key, String requestHash) {
        for (int attempt = 0; attempt < 25; attempt++) {
            PaymentIdempotencyRecord existing = requiresNewTx.execute(status ->
                    repository.findByScopeAndIdempotencyKey(scope, key).orElse(null));
            if (existing == null) {
                throw new DuplicateResourceException("Concurrent idempotency state changed; please retry.");
            }
            if (!requestHash.equals(existing.getRequestHash())) {
                throw new BusinessRuleException(
                        "IDEMPOTENCY_KEY_CONFLICT",
                        "This Idempotency-Key was already used with different request parameters or amount."
                );
            }
            if ("COMPLETED".equals(existing.getStatus()) && existing.getResponseBody() != null) {
                return existing;
            }
            try {
                Thread.sleep(40L);
            } catch (InterruptedException ie) {
                Thread.currentThread().interrupt();
                break;
            }
        }
        throw new DuplicateResourceException("A payment request with this Idempotency-Key is currently in progress.");
    }

    public void markCompleted(Long recordId, int httpStatus, String responseJson) {
        requiresNewTx.executeWithoutResult(status -> repository.findById(recordId).ifPresent(rec -> {
            rec.setStatus("COMPLETED");
            rec.setResponseStatus(httpStatus);
            rec.setResponseBody(responseJson);
            rec.setUpdatedAt(Instant.now());
            repository.save(rec);
        }));
    }

    public void deleteClaimSafely(Long recordId) {
        if (recordId == null) {
            return;
        }
        try {
            requiresNewTx.executeWithoutResult(status -> repository.deleteById(recordId));
        } catch (Exception ignored) {
            // Preserve original domain exception
        }
    }

    private String computeHash(Object payload) {
        try {
            return HashUtils.sha256Hex(objectMapper.writeValueAsString(payload));
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to hash request payload for idempotency.", ex);
        }
    }

    private String serialize(Object result) {
        try {
            return objectMapper.writeValueAsString(result);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to serialize idempotent response.", ex);
        }
    }

    private <T> T deserialize(String json, TypeReference<T> type) {
        try {
            return objectMapper.readValue(json, type);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to deserialize cached idempotent response.", ex);
        }
    }

    private <T> T deserialize(String json, Class<T> type) {
        try {
            return objectMapper.readValue(json, type);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to deserialize cached idempotent response.", ex);
        }
    }

    /**
     * Outcome of attempting to claim an idempotency reservation for a gateway mutation.
     * CLAIMED: the caller owns the reservation and may execute the action.
     * DUPLICATE_COMPLETED: a previous request with the same scope+key already completed -> reject.
     * DUPLICATE_IN_PROGRESS: a previous request with the same scope+key is still in flight -> reject.
     */
    public enum Claim { CLAIMED, DUPLICATE_COMPLETED, DUPLICATE_IN_PROGRESS }

    public record ClaimOutcome(Claim claim, Long recordId, String cachedJson) {
    }

    /**
     * Atomically claims an idempotency reservation backed by the unique (scope, idempotency_key)
     * constraint. Returns CLAIMED when the insert succeeded; otherwise inspects the existing record
     * and reports whether it is completed or still in progress. Never replays a completed response -
     * the caller decides (reject with 422 for duplicate settlement attempts).
     */
    public ClaimOutcome tryClaimReservation(
            String scope, String key, Object canonicalPayload, Long actorId
    ) {
        String normalizedKey = key.trim();
        if (normalizedKey.length() > MAX_KEY_LENGTH) {
            throw new BusinessRuleException("INVALID_IDEMPOTENCY_KEY", "Idempotency key exceeds 120 characters.");
        }
        String requestHash = computeHash(canonicalPayload);
        try {
            Long id = requiresNewTx.execute(status -> {
                PaymentIdempotencyRecord rec = new PaymentIdempotencyRecord();
                rec.setScope(scope);
                rec.setIdempotencyKey(normalizedKey);
                rec.setRequestHash(requestHash);
                rec.setActorUserId(actorId);
                rec.setStatus("IN_PROGRESS");
                rec.setCreatedAt(Instant.now());
                rec.setUpdatedAt(Instant.now());
                return repository.saveAndFlush(rec).getId();
            });
            return new ClaimOutcome(Claim.CLAIMED, id, null);
        } catch (DataIntegrityViolationException ex) {
            PaymentIdempotencyRecord existing = requiresNewTx.execute(status ->
                    repository.findByScopeAndIdempotencyKey(scope, normalizedKey).orElse(null));
            if (existing == null) {
                return new ClaimOutcome(Claim.DUPLICATE_IN_PROGRESS, null, null);
            }
            if ("COMPLETED".equals(existing.getStatus()) && existing.getResponseBody() != null) {
                return new ClaimOutcome(Claim.DUPLICATE_COMPLETED, existing.getId(), existing.getResponseBody());
            }
            return new ClaimOutcome(Claim.DUPLICATE_IN_PROGRESS, existing.getId(), null);
        }
    }
}
