package com.friendship.service.impl;

import com.friendship.dto.request.QuotationLineItemRequest;
import com.friendship.entity.Invoice;
import com.friendship.entity.InvoiceItem;
import com.friendship.entity.Quotation;
import com.friendship.entity.QuotationItem;
import com.friendship.exception.BusinessRuleException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

/**
 * Backend-authoritative financial calculator for quotation line items and totals.
 */
@Component
public class QuotationPricingEngine {

    private static final Map<String, BigDecimal> RATE_CATALOG = Map.of(
            "RATE_ARCH_DAY", new BigDecimal("18000.00"),
            "RATE_DEV_SPRINT", new BigDecimal("125000.00"),
            "RATE_QA_CYCLE", new BigDecimal("45000.00"),
            "RATE_CLOUD_AUDIT", new BigDecimal("95000.00"),
            "RATE_RETAINER_MO", new BigDecimal("60000.00")
    );

    private static final Map<String, BigDecimal> DISCOUNT_RATES = Map.of(
            "NONE", BigDecimal.ZERO,
            "LOYALTY_5", new BigDecimal("0.05"),
            "VOLUME_10", new BigDecimal("0.10"),
            "PARTNER_15", new BigDecimal("0.15")
    );

    private static final Map<String, BigDecimal> TAX_RATES = Map.of(
            "NONE", BigDecimal.ZERO,
            "ZERO_TAX", BigDecimal.ZERO,
            "EXEMPT", BigDecimal.ZERO,
            "GST_5", new BigDecimal("0.05"),
            "GST_12", new BigDecimal("0.12"),
            "GST_18", new BigDecimal("0.18")
    );

    public void applyPricing(Quotation quotation, List<QuotationLineItemRequest> itemRequests) {
        PricingSummary summary = computeLinePricing(itemRequests);
        quotation.getItems().clear();
        for (ComputedLine line : summary.lines()) {
            QuotationItem item = new QuotationItem();
            item.setQuotation(quotation);
            item.setSortOrder(line.sortOrder());
            item.setItemName(line.itemName());
            item.setDescription(line.description());
            item.setQuantity(line.quantity());
            item.setUnitPrice(line.unitPrice());
            item.setRateRef(line.rateRef());
            item.setTaxCode(line.taxCode());
            item.setDiscountCode(line.discountCode());
            item.setLineSubtotal(line.lineSubtotal());
            item.setLineDiscount(line.lineDiscount());
            item.setLineTax(line.lineTax());
            item.setLineTotal(line.lineTotal());
            quotation.getItems().add(item);
        }
        quotation.setSubtotal(summary.subtotal());
        quotation.setDiscountTotal(summary.discountTotal());
        quotation.setTaxTotal(summary.taxTotal());
        quotation.setGrandTotal(summary.grandTotal());
        quotation.setBalance(summary.grandTotal());
    }

    public List<InvoiceItem> buildInvoiceItems(Invoice invoice, List<QuotationLineItemRequest> itemRequests) {
        PricingSummary summary = computeLinePricing(itemRequests);
        List<InvoiceItem> items = new ArrayList<>();
        for (ComputedLine line : summary.lines()) {
            InvoiceItem item = new InvoiceItem();
            item.setInvoice(invoice);
            item.setSortOrder(line.sortOrder());
            item.setItemName(line.itemName());
            item.setDescription(line.description());
            item.setQuantity(line.quantity());
            item.setUnitPrice(line.unitPrice());
            item.setTaxCode(line.taxCode());
            item.setDiscountCode(line.discountCode());
            item.setLineSubtotal(line.lineSubtotal());
            item.setLineDiscount(line.lineDiscount());
            item.setLineTax(line.lineTax());
            item.setLineTotal(line.lineTotal());
            items.add(item);
        }
        invoice.setSubtotal(summary.subtotal());
        invoice.setDiscountTotal(summary.discountTotal());
        invoice.setTaxTotal(summary.taxTotal());
        invoice.setGrandTotal(summary.grandTotal());
        return items;
    }

    private PricingSummary computeLinePricing(List<QuotationLineItemRequest> itemRequests) {
        if (itemRequests == null || itemRequests.isEmpty()) {
            throw new BusinessRuleException("EMPTY_ITEMS", "At least one line item is required.");
        }

        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal discountTotal = BigDecimal.ZERO;
        BigDecimal taxTotal = BigDecimal.ZERO;
        List<ComputedLine> lines = new ArrayList<>();

        for (int i = 0; i < itemRequests.size(); i++) {
            QuotationLineItemRequest req = itemRequests.get(i);
            BigDecimal unitPrice = resolveUnitPrice(req);
            String discountCode = normalizeCode(req.discountCode(), "NONE");
            String taxCode = normalizeCode(req.taxCode(), "GST_18");

            BigDecimal discountRate = DISCOUNT_RATES.get(discountCode);
            if (discountRate == null) {
                throw new BusinessRuleException("INVALID_DISCOUNT_CODE", "Unsupported discount code: " + discountCode);
            }
            BigDecimal taxRate = TAX_RATES.get(taxCode);
            if (taxRate == null) {
                throw new BusinessRuleException("INVALID_TAX_CODE", "Unsupported tax code: " + taxCode);
            }

            BigDecimal quantity = req.quantity().setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineSubtotal = quantity.multiply(unitPrice).setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineDiscount = lineSubtotal.multiply(discountRate).setScale(2, RoundingMode.HALF_UP);
            BigDecimal taxable = lineSubtotal.subtract(lineDiscount);
            BigDecimal lineTax = taxable.multiply(taxRate).setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineTotal = taxable.add(lineTax).setScale(2, RoundingMode.HALF_UP);

            lines.add(new ComputedLine(
                    i,
                    req.itemName().trim(),
                    req.description() != null && !req.description().isBlank() ? req.description().trim() : null,
                    quantity,
                    unitPrice,
                    req.rateRef() != null && !req.rateRef().isBlank() ? req.rateRef().trim().toUpperCase() : null,
                    taxCode,
                    discountCode,
                    lineSubtotal,
                    lineDiscount,
                    lineTax,
                    lineTotal
            ));

            subtotal = subtotal.add(lineSubtotal);
            discountTotal = discountTotal.add(lineDiscount);
            taxTotal = taxTotal.add(lineTax);
        }

        BigDecimal scaledSub = subtotal.setScale(2, RoundingMode.HALF_UP);
        BigDecimal scaledDisc = discountTotal.setScale(2, RoundingMode.HALF_UP);
        BigDecimal scaledTax = taxTotal.setScale(2, RoundingMode.HALF_UP);
        BigDecimal grandTotal = scaledSub.subtract(scaledDisc).add(scaledTax).setScale(2, RoundingMode.HALF_UP);
        return new PricingSummary(lines, scaledSub, scaledDisc, scaledTax, grandTotal);
    }

    private record ComputedLine(
            int sortOrder,
            String itemName,
            String description,
            BigDecimal quantity,
            BigDecimal unitPrice,
            String rateRef,
            String taxCode,
            String discountCode,
            BigDecimal lineSubtotal,
            BigDecimal lineDiscount,
            BigDecimal lineTax,
            BigDecimal lineTotal
    ) {
    }

    private record PricingSummary(
            List<ComputedLine> lines,
            BigDecimal subtotal,
            BigDecimal discountTotal,
            BigDecimal taxTotal,
            BigDecimal grandTotal
    ) {
    }

    private BigDecimal resolveUnitPrice(QuotationLineItemRequest req) {
        BigDecimal explicit = req.unitPriceInput() != null ? req.unitPriceInput() : req.unitPrice();
        if (explicit != null) {
            return explicit.setScale(2, RoundingMode.HALF_UP);
        }
        if (req.rateRef() != null && !req.rateRef().isBlank()) {
            String key = req.rateRef().trim().toUpperCase();
            BigDecimal rate = RATE_CATALOG.get(key);
            if (rate == null) {
                throw new BusinessRuleException("INVALID_RATE_REF", "Unknown rate reference: " + key);
            }
            return rate;
        }
        throw new BusinessRuleException(
                "INVALID_LINE_ITEM_PRICE",
                "Provide either a unitPriceInput or a valid rateRef for item '" + req.itemName() + "'."
        );
    }

    private String normalizeCode(String raw, String fallback) {
        if (raw == null || raw.isBlank()) {
            return fallback;
        }
        return raw.trim().toUpperCase();
    }
}
