package com.bluemoon.web;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/finance")
@PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
public class ReconciliationController {
    private static final BigDecimal EPS = new BigDecimal("0.01");

    private final BillingPeriodRepository periodRepository;
    private final InvoiceRepository invoiceRepository;
    private final InvoiceItemRepository itemRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentAllocationRepository allocationRepository;
    private final ApartmentRepository apartmentRepository;
    private final FloorRepository floorRepository;
    private final MeterReadingRepository readingRepository;

    public ReconciliationController(BillingPeriodRepository periodRepository,
                                    InvoiceRepository invoiceRepository,
                                    InvoiceItemRepository itemRepository,
                                    PaymentRepository paymentRepository,
                                    PaymentAllocationRepository allocationRepository,
                                    ApartmentRepository apartmentRepository,
                                    FloorRepository floorRepository,
                                    MeterReadingRepository readingRepository) {
        this.periodRepository = periodRepository;
        this.invoiceRepository = invoiceRepository;
        this.itemRepository = itemRepository;
        this.paymentRepository = paymentRepository;
        this.allocationRepository = allocationRepository;
        this.apartmentRepository = apartmentRepository;
        this.floorRepository = floorRepository;
        this.readingRepository = readingRepository;
    }

    @GetMapping("/reconciliation")
    public Map<String, Object> reconciliation(@RequestParam(required = false) Long billingPeriodId,
                                              @RequestParam(required = false) Long buildingId,
                                              @RequestParam(required = false) Long floorId,
                                              @RequestParam(required = false) Long apartmentId) {
        BillingPeriod period = billingPeriodId == null ? null
                : periodRepository.findById(billingPeriodId).orElse(null);
        Set<Long> scope = scopeApartmentIds(buildingId, floorId, apartmentId);
        List<Invoice> scopedInvoices = (billingPeriodId == null
                ? invoiceRepository.findAll()
                : invoiceRepository.findByBillingPeriodId(billingPeriodId)).stream()
                .filter(inv -> scope == null || scope.contains(inv.apartmentId))
                .toList();

        List<Map<String, Object>> invoiceTotalIssues = new ArrayList<>();
        List<Map<String, Object>> itemAmountIssues = new ArrayList<>();
        List<Map<String, Object>> meterIssues = new ArrayList<>();
        List<Map<String, Object>> statusIssues = new ArrayList<>();
        List<Map<String, Object>> overpaidIssues = new ArrayList<>();

        BigDecimal invoiceTotal = BigDecimal.ZERO;
        BigDecimal itemTotal = BigDecimal.ZERO;
        BigDecimal paidTotal = BigDecimal.ZERO;
        BigDecimal outstanding = BigDecimal.ZERO;
        Map<Long, BigDecimal> confirmedPaidByInvoice = new LinkedHashMap<>();

        for (Invoice invoice : scopedInvoices) {
            Apartment apartment = apartmentRepository.findById(invoice.apartmentId).orElse(null);
            BillingPeriod invoicePeriod = periodRepository.findById(invoice.billingPeriodId).orElse(null);
            String apartmentCode = apartment == null ? "" : apartment.apartmentCode;
            String periodName = invoicePeriod == null ? "" : invoicePeriod.name;
            boolean effective = !"CANCELLED".equals(invoice.status) && !"DRAFT".equals(invoice.status);

            List<InvoiceItem> items = itemRepository.findByInvoiceId(invoice.id);
            BigDecimal sumItems = items.stream().map(it -> Common.nz(it.amount)).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal storedTotal = Common.nz(invoice.totalAmount);
            if (effective) {
                invoiceTotal = invoiceTotal.add(storedTotal);
                itemTotal = itemTotal.add(sumItems);
            }
            BigDecimal totalDiff = storedTotal.subtract(sumItems);
            if (totalDiff.abs().compareTo(EPS) >= 0) {
                invoiceTotalIssues.add(issue(
                        invoice.invoiceNumber, apartmentCode, periodName,
                        sumItems, storedTotal, totalDiff,
                        "Tổng hóa đơn khác tổng các dòng phí"));
            }

            for (InvoiceItem item : items) {
                BigDecimal quantity = Common.nz(item.quantity);
                BigDecimal unitPrice = Common.nz(item.unitPrice);
                BigDecimal expectedAmount = quantity.multiply(unitPrice).setScale(2, RoundingMode.HALF_UP);
                BigDecimal actualAmount = Common.nz(item.amount);
                BigDecimal amountDiff = actualAmount.subtract(expectedAmount);
                if (amountDiff.abs().compareTo(EPS) >= 0) {
                    itemAmountIssues.add(issue(
                            invoice.invoiceNumber + " · " + item.description, apartmentCode, periodName,
                            expectedAmount, actualAmount, amountDiff,
                            "Thành tiền khác số lượng × đơn giá (" + quantity + " × " + unitPrice + ")"));
                }
                if (item.meterReadingId != null) {
                    MeterReading reading = readingRepository.findById(item.meterReadingId).orElse(null);
                    if (reading == null) {
                        meterIssues.add(issue(
                                invoice.invoiceNumber + " · " + item.description, apartmentCode, periodName,
                                quantity, BigDecimal.ZERO, quantity.negate(),
                                "Không tìm thấy chỉ số công tơ liên kết"));
                    } else {
                        BigDecimal readingConsumption = Common.nz(reading.consumption);
                        BigDecimal consumptionDiff = quantity.subtract(readingConsumption);
                        if (consumptionDiff.abs().compareTo(EPS) >= 0 || !"VERIFIED".equals(reading.status)) {
                            meterIssues.add(issue(
                                    invoice.invoiceNumber + " · " + item.description, apartmentCode, periodName,
                                    readingConsumption, quantity, consumptionDiff,
                                    "Số lượng phí khác tiêu thụ công tơ" + ("VERIFIED".equals(reading.status) ? "" : " (chỉ số chưa VERIFIED)")));
                        }
                    }
                }
            }

            List<PaymentAllocation> allocations = allocationRepository.findByIdInvoiceId(invoice.id);
            BigDecimal paid = BigDecimal.ZERO;
            for (PaymentAllocation allocation : allocations) {
                Payment payment = paymentRepository.findById(allocation.id.paymentId).orElse(null);
                if (payment != null && "CONFIRMED".equals(payment.status)) {
                    paid = paid.add(Common.nz(allocation.amount));
                }
            }
            confirmedPaidByInvoice.put(invoice.id, paid);

            if (effective) {
                paidTotal = paidTotal.add(paid);
                outstanding = outstanding.add(storedTotal.subtract(paid).max(BigDecimal.ZERO));
            }
            if ("DRAFT".equals(invoice.status) || "CANCELLED".equals(invoice.status)) {
                if (paid.signum() > 0) {
                    statusIssues.add(issue(
                            invoice.invoiceNumber, apartmentCode, periodName,
                            BigDecimal.ZERO, paid, paid,
                            "Hóa đơn " + invoice.status + " nhưng đã có tiền phân bổ xác nhận"));
                }
                continue;
            }
            String expectedStatus = paid.compareTo(storedTotal) >= 0 ? "PAID"
                    : paid.signum() > 0 ? "PARTIALLY_PAID" : "ISSUED";
            if (!expectedStatus.equals(invoice.status)) {
                statusIssues.add(issue(
                        invoice.invoiceNumber, apartmentCode, periodName,
                        BigDecimal.ZERO, paid, paid,
                        "Trạng thái hiện tại " + invoice.status + " không khớp số đã thu " + paid + " (mong đợi " + expectedStatus + ")"));
            }
            if (paid.subtract(storedTotal).compareTo(EPS) > 0) {
                BigDecimal diff = paid.subtract(storedTotal);
                overpaidIssues.add(issue(
                        invoice.invoiceNumber, apartmentCode, periodName,
                        storedTotal, paid, diff,
                        "Đã thu vượt tổng hóa đơn"));
            }
        }

        Set<Long> scopedInvoiceIds = scopedInvoices.stream().map(inv -> inv.id).collect(Collectors.toSet());
        List<Payment> scopedPayments = paymentRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(payment -> {
                    if (billingPeriodId == null && scope == null) return true;
                    return allocationRepository.findByIdPaymentId(payment.id).stream()
                            .anyMatch(al -> scopedInvoiceIds.contains(al.id.invoiceId));
                }).toList();

        BigDecimal unallocatedTotal = BigDecimal.ZERO;
        List<Map<String, Object>> unallocatedIssues = new ArrayList<>();
        List<Map<String, Object>> invalidAllocationIssues = new ArrayList<>();
        for (Payment payment : scopedPayments) {
            List<PaymentAllocation> allocations = allocationRepository.findByIdPaymentId(payment.id);
            BigDecimal allocated = allocations.stream().map(al -> Common.nz(al.amount)).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal paymentAmount = Common.nz(payment.amount);
            BigDecimal diff = allocated.subtract(paymentAmount);
            if (diff.abs().compareTo(EPS) >= 0) {
                if (paymentAmount.subtract(allocated).signum() > 0) {
                    unallocatedTotal = unallocatedTotal.add(paymentAmount.subtract(allocated));
                }
                unallocatedIssues.add(issue(
                        payment.paymentNumber, "", "", paymentAmount, allocated, diff,
                        "Tổng phân bổ khác số tiền phiếu thu (chênh lệch = phân bổ − phiếu thu)"));
            }
            for (PaymentAllocation allocation : allocations) {
                Invoice invoice = invoiceRepository.findById(allocation.id.invoiceId).orElse(null);
                if (invoice == null) {
                    invalidAllocationIssues.add(issue(
                            payment.paymentNumber + " → hóa đơn #" + allocation.id.invoiceId, "", "",
                            Common.nz(allocation.amount), BigDecimal.ZERO, Common.nz(allocation.amount).negate(),
                            "Phân bổ tới hóa đơn không tồn tại"));
                } else if ("DRAFT".equals(invoice.status) || "CANCELLED".equals(invoice.status)) {
                    invalidAllocationIssues.add(issue(
                            payment.paymentNumber + " → " + invoice.invoiceNumber, "", "",
                            BigDecimal.ZERO, Common.nz(allocation.amount), Common.nz(allocation.amount),
                            "Phân bổ vào hóa đơn " + invoice.status));
                }
            }
        }

        List<Map<String, Object>> checks = new ArrayList<>();
        checks.add(check("invoice_total_mismatch", "Tổng hóa đơn vs tổng dòng phí", "ERROR", invoiceTotalIssues));
        checks.add(check("item_amount_mismatch", "Thành tiền dòng phí vs số lượng × đơn giá", "ERROR", itemAmountIssues));
        checks.add(check("meter_consumption_mismatch", "Tiêu thụ trên hóa đơn vs chỉ số công tơ", "ERROR", meterIssues));
        checks.add(check("invoice_status_mismatch", "Trạng thái hóa đơn vs số tiền đã thu", "WARNING", statusIssues));
        checks.add(check("overpaid_invoice", "Hóa đơn bị thu vượt tổng", "ERROR", overpaidIssues));
        checks.add(check("payment_unallocated", "Phiếu thu vs tổng phân bổ", "WARNING", unallocatedIssues));
        checks.add(check("invalid_allocation_invoice", "Phân bổ vào hóa đơn nháp/đã hủy/không tồn tại", "ERROR", invalidAllocationIssues));

        int issueCount = checks.stream().mapToInt(item -> ((Number) item.get("count")).intValue()).sum();
        boolean hasError = checks.stream().anyMatch(item -> ((Number) item.get("count")).intValue() > 0
                && "ERROR".equals(item.get("severity")));
        String status = issueCount == 0 ? "OK" : hasError ? "ERROR" : "WARNING";

        Map<String, Object> summary = Common.map(
                "invoiceCount", scopedInvoices.stream().filter(inv -> !"CANCELLED".equals(inv.status) && !"DRAFT".equals(inv.status)).count(),
                "invoiceTotal", invoiceTotal,
                "itemTotal", itemTotal,
                "totalDifference", invoiceTotal.subtract(itemTotal).setScale(2, RoundingMode.HALF_UP),
                "paidTotal", paidTotal,
                "outstanding", outstanding,
                "unallocatedPaymentTotal", unallocatedTotal,
                "issueCount", issueCount,
                "status", status,
                "periodId", billingPeriodId,
                "periodName", period == null ? "" : period.name);

        return Common.map("summary", summary, "checks", checks);
    }

    private Map<String, Object> check(String key, String label, String severity, List<Map<String, Object>> items) {
        BigDecimal totalDiff = BigDecimal.ZERO;
        for (Map<String, Object> item : items) {
            Object diff = item.get("difference");
            if (diff instanceof BigDecimal value) totalDiff = totalDiff.add(value.abs());
        }
        return Common.map("key", key, "label", label, "severity", severity,
                "count", items.size(), "totalDifference", totalDiff.setScale(2, RoundingMode.HALF_UP),
                "items", items);
    }

    private Map<String, Object> issue(String reference, String apartmentCode, String periodName,
                                      BigDecimal expected, BigDecimal actual, BigDecimal difference, String detail) {
        return Common.map(
                "reference", reference,
                "apartmentCode", apartmentCode,
                "periodName", periodName,
                "expected", expected == null ? BigDecimal.ZERO : expected.setScale(2, RoundingMode.HALF_UP),
                "actual", actual == null ? BigDecimal.ZERO : actual.setScale(2, RoundingMode.HALF_UP),
                "difference", difference == null ? BigDecimal.ZERO : difference.setScale(2, RoundingMode.HALF_UP),
                "detail", detail);
    }

    private Set<Long> scopeApartmentIds(Long buildingId, Long floorId, Long apartmentId) {
        if (buildingId == null && floorId == null && apartmentId == null) return null;
        if (apartmentId != null) {
            Set<Long> one = new HashSet<>();
            one.add(apartmentId);
            return one;
        }
        List<Long> floorIds;
        if (floorId != null) {
            floorIds = List.of(floorId);
        } else {
            floorIds = floorRepository.findByBuildingIdOrderByFloorNumberAsc(buildingId)
                    .stream().map(f -> f.id).toList();
        }
        if (floorIds.isEmpty()) return new HashSet<>();
        return apartmentRepository.findByFloorIdIn(floorIds).stream()
                .map(a -> a.id).collect(Collectors.toSet());
    }
}
