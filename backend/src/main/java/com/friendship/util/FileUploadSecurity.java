package com.friendship.util;

import com.friendship.exception.BusinessRuleException;
import java.nio.file.Path;
import java.util.Locale;
import java.util.Set;
import org.springframework.web.multipart.MultipartFile;

/**
 * Shared security validator for multipart file uploads and safe download MIME resolution.
 * Rejects executable/active web payloads (.html, .svg, .js, scripts) while sanitizing stored filenames.
 */
public final class FileUploadSecurity {

    public static final long DEFAULT_MAX_BYTES = 15L * 1024L * 1024L;
    public static final long FINANCE_MAX_BYTES = 10L * 1024L * 1024L;

    public static final Set<String> FINANCE_ALLOWED_EXTENSIONS = Set.of(
            "pdf", "png", "jpg", "jpeg", "webp", "csv", "xlsx"
    );

    public static final Set<String> DOCUMENT_ALLOWED_EXTENSIONS = Set.of(
            "pdf", "png", "jpg", "jpeg", "webp", "csv", "xlsx", "xls",
            "doc", "docx", "txt", "md", "json", "zip"
    );

    private static final Set<String> BLOCKED_EXTENSIONS = Set.of(
            "html", "htm", "xhtml", "svg", "xml", "js", "mjs", "cjs", "ts",
            "jsx", "tsx", "jsp", "php", "asp", "aspx", "exe", "dll", "bat",
            "cmd", "ps1", "sh", "bash", "jar", "war", "msi", "vbs", "hta"
    );

    private static final Set<String> SAFE_INLINE_OR_TYPED_MIMES = Set.of(
            "application/pdf",
            "image/png",
            "image/jpeg",
            "image/webp",
            "text/plain",
            "text/csv",
            "text/markdown",
            "application/json",
            "application/zip",
            "application/vnd.ms-excel",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );

    private FileUploadSecurity() {
    }

    public record ValidatedUpload(String safeFileName, String extension, String safeContentType) {
    }

    public static ValidatedUpload validateUpload(
            MultipartFile file,
            Set<String> allowedExtensions,
            long maxBytes
    ) {
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("EMPTY_FILE", "Uploaded file cannot be empty.");
        }
        if (file.getSize() > maxBytes) {
            throw new BusinessRuleException(
                    "FILE_TOO_LARGE",
                    "Uploaded file exceeds maximum allowed size (" + (maxBytes / (1024L * 1024L)) + " MB)."
            );
        }

        String rawName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "upload.bin";
        String baseName = Path.of(rawName).getFileName().toString().replaceAll("[^A-Za-z0-9._-]", "_");
        if (baseName.isBlank() || ".".equals(baseName) || "..".equals(baseName)) {
            baseName = "upload.bin";
        }

        String ext = extractExtension(baseName);
        if (ext.isEmpty() || BLOCKED_EXTENSIONS.contains(ext) || !allowedExtensions.contains(ext)) {
            throw new BusinessRuleException(
                    "UNSUPPORTED_FILE_TYPE",
                    "File type is not allowed. Allowed formats: " + String.join(", ", allowedExtensions.stream().sorted().toList()) + "."
            );
        }

        String rawMime = file.getContentType() != null ? file.getContentType().trim().toLowerCase(Locale.ROOT) : "";
        int semi = rawMime.indexOf(';');
        if (semi > 0) {
            rawMime = rawMime.substring(0, semi).trim();
        }
        if (rawMime.contains("html") || rawMime.contains("svg") || rawMime.contains("javascript")
                || rawMime.contains("ecmascript") || rawMime.contains("xml")) {
            throw new BusinessRuleException(
                    "UNSUPPORTED_FILE_TYPE",
                    "Active HTML/SVG/script content types are not permitted for security reasons."
            );
        }

        String safeMime = sanitizeDownloadMimeType(rawMime, ext);
        return new ValidatedUpload(baseName, ext, safeMime);
    }

    public static String sanitizeDownloadMimeType(String storedMime, String extensionOrFilename) {
        String normalized = storedMime != null ? storedMime.trim().toLowerCase(Locale.ROOT) : "";
        int semi = normalized.indexOf(';');
        if (semi > 0) {
            normalized = normalized.substring(0, semi).trim();
        }
        if (SAFE_INLINE_OR_TYPED_MIMES.contains(normalized)) {
            return normalized;
        }
        String ext = extractExtension(extensionOrFilename);
        return switch (ext) {
            case "pdf" -> "application/pdf";
            case "png" -> "image/png";
            case "jpg", "jpeg" -> "image/jpeg";
            case "webp" -> "image/webp";
            case "txt" -> "text/plain";
            case "csv" -> "text/csv";
            default -> "application/octet-stream";
        };
    }

    private static String extractExtension(String nameOrExt) {
        if (nameOrExt == null || nameOrExt.isBlank()) {
            return "";
        }
        String clean = nameOrExt.trim().toLowerCase(Locale.ROOT);
        int dot = clean.lastIndexOf('.');
        if (dot >= 0 && dot < clean.length() - 1) {
            return clean.substring(dot + 1);
        }
        return clean.contains("/") ? "" : clean;
    }
}
