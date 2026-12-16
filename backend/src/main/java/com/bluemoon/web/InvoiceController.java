package com.bluemoon.web;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.security.AuthUser;
import com.bluemoon.service.AuditService;
import com.bluemoon.service.InvoiceService;
import com.bluemoon.service.ViewService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
public class InvoiceController {
    private final InvoiceRepository invoiceRepository;
    private final InvoiceItemRepository itemRepository;
    private final BillingPeriodRepository periodRepository;
    private final ApartmentRepository apartmentRepository;
    private final FloorRepository floorRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentAllocationRepository allocationRepository;
    private final InvoiceService invoiceService;
    private final ViewService viewService;
    private final AuditService auditService;

    public InvoiceController(InvoiceRepository invoiceRepository, InvoiceItemRepository itemRepository,
                             BillingPeriodRepository periodRepository, ApartmentRepository apartmentRepository,
                             FloorRepository floorRepository, PaymentRepository paymentRepository,
                             PaymentAllocationRepository allocationRepository, InvoiceService invoiceService,
                             ViewService viewService, AuditService auditService) {
        this.invoiceRepository = invoiceRepository;
        this.itemRepository = itemRepository;
        this.periodRepository = periodRepository;
        this.apartmentRepository = apartmentRepository;
        this.floorRepository = floorRepository;
        this.paymentRepository = paymentRepository;
        this.allocationRepository = allocationRepository;
        this.invoiceService = invoiceService;
        this.viewService = viewService;
        this.auditService = auditService;
    }

    public record GenerateRequest(Long billingPeriodId, Long buildingId) {
    }

    public record CancelRequest(String reason) {
    }

    public record AllocationRequest(Long invoiceId, BigDecimal amount) {
    }

    public record PaymentRequest(String paymentMethod, BigDecimal amount, String transactionRef,
                                 String note, List<AllocationRequest> allocations) {
    }

    // ---------- Invoices ----------
    @GetMapping("/invoices")
    public List<Map<String, Object>> invoices(@RequestParam(required = false) Long billingPeriodId,
                                              @RequestParam(required = false) Long apartmentId,
                                              @RequestParam(required = false) Long buildingId,
                                              @RequestParam(required = false) Long floorId,
                                              @RequestParam(required = false) String status) {
        List<Invoice> list;
        if (apartmentId != null) list = invoiceRepository.findByApartmentIdOrderByCreatedAtDesc(apartmentId);
        else if (billingPeriodId != null) list = invoiceRepository.findByBillingPeriodId(billingPeriodId);
        else list = invoiceRepository.findAllByOrderByCreatedAtDesc();
        Set<Long> scope = scopeApartmentIds(buildingId, floorId, apartmentId);
        return list.stream()
                .filter(i -> scope == null || scope.contains(i.apartmentId))
                .filter(i -> status == null || status.isBlank() || status.equals(i.status))
                .map(viewService::invoiceView).toList();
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

    @GetMapping("/invoices/{id}")
    public Map<String, Object> invoice(@PathVariable Long id) {
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy hóa đơn"));
        Map<String, Object> view = viewService.invoiceView(invoice);
        view.put("items", itemRepository.findByInvoiceId(id).stream().map(viewService::invoiceItemView).toList());
        return view;
    }

    @PostMapping("/invoices/preview")
    public List<Map<String, Object>> preview(@RequestBody GenerateRequest req) {
        BillingPeriod period = periodRepository.findById(req.billingPeriodId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy kỳ thanh toán"));
        return invoiceService.preview(period, apartmentsFor(req.buildingId()));
    }

    @PostMapping("/invoices/generate")
    public Map<String, Object> generate(@AuthenticationPrincipal AuthUser user, @RequestBody GenerateRequest req) {
        BillingPeriod period = periodRepository.findById(req.billingPeriodId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy kỳ thanh toán"));
        invoiceService.validatePeriod(period);
        ensurePeriodOpen(period);
        return invoiceService.generate(period, apartmentsFor(req.buildingId()), user.id());
    }

    @PatchMapping("/invoices/{id}/issue")
    public Map<String, Object> issue(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy hóa đơn"));
        if (!"DRAFT".equals(invoice.status)) {
            throw ApiException.badRequest("Chỉ có thể phát hành hóa đơn ở trạng thái nháp");
        }
        ensureInvoicePeriodOpen(invoice);
        invoice.status = "ISSUED";
        invoice.issuedBy = user.id();
        invoice.issuedAt = LocalDateTime.now();
        invoice.updatedAt = LocalDateTime.now();
        invoiceRepository.save(invoice);
        auditService.log(user.id(), "Phát hành hóa đơn", "INVOICE", invoice.id, "Phát hành " + invoice.invoiceNumber);
        return viewService.invoiceView(invoice);
    }

    @PatchMapping("/invoices/{id}/cancel")
    public Map<String, Object> cancel(@AuthenticationPrincipal AuthUser user,
                                      @PathVariable Long id, @RequestBody CancelRequest req) {
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy hóa đơn"));
        if (req.reason() == null || req.reason().isBlank()) {
            throw ApiException.badRequest("Vui lòng nhập lý do hủy hóa đơn");
        }
        if ("CANCELLED".equals(invoice.status)) {
            throw ApiException.badRequest("Hóa đơn này đã được hủy");
        }
        if ("PAID".equals(invoice.status)) {
            throw ApiException.badRequest("Không thể hủy hóa đơn đã thanh toán đủ");
        }
        ensureInvoicePeriodOpen(invoice);
        boolean hasOpenPayment = allocationRepository.findByIdInvoiceId(invoice.id).stream()
                .anyMatch(a -> paymentRepository.findById(a.id.paymentId)
                        .map(p -> "CONFIRMED".equals(p.status) || "PENDING".equals(p.status))
                        .orElse(false));
        if (hasOpenPayment) {
            throw ApiException.badRequest("Hóa đơn đang có thanh toán chờ hoặc đã xác nhận, không thể hủy");
        }
        invoice.status = "CANCELLED";
        invoice.cancelledBy = user.id();
        invoice.cancelledAt = LocalDateTime.now();
        invoice.cancelReason = req.reason();
        invoice.updatedAt = LocalDateTime.now();
        invoiceRepository.save(invoice);
        auditService.log(user.id(), "Hủy hóa đơn", "INVOICE", invoice.id, req.reason());
        return viewService.invoiceView(invoice);
    }

    private List<Apartment> apartmentsFor(Long buildingId) {
        if (buildingId == null) {
            return apartmentRepository.findAllByOrderByApartmentCodeAsc();
        }
        List<Long> floorIds = floorRepository.findByBuildingIdOrderByFloorNumberAsc(buildingId)
                .stream().map(f -> f.id).toList();
        return floorIds.isEmpty() ? new ArrayList<>() : apartmentRepository.findByFloorIdIn(floorIds);
    }

    private void ensureInvoicePeriodOpen(Invoice invoice) {
        BillingPeriod period = periodRepository.findById(invoice.billingPeriodId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy kỳ thanh toán"));
        ensurePeriodOpen(period);
    }

    private void ensurePeriodOpen(BillingPeriod period) {
        if ("CLOSED".equals(period.status)) {
            throw ApiException.badRequest("Kỳ " + period.name + " đã đóng. Mở lại kỳ trước khi thay đổi.");
        }
    }

    // ---------- Payments ----------
    @GetMapping("/payments")
    public List<Map<String, Object>> payments(@RequestParam(required = false) String status,
                                              @RequestParam(required = false) Long buildingId,
                                              @RequestParam(required = false) Long floorId,
                                              @RequestParam(required = false) Long apartmentId) {
        Set<Long> scope = scopeApartmentIds(buildingId, floorId, apartmentId);
        return paymentRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(p -> status == null || status.isBlank() || status.equals(p.status))
                .filter(p -> scope == null || allocationRepository.findByIdPaymentId(p.id).stream()
                        .map(a -> invoiceRepository.findById(a.id.invoiceId).orElse(null))
                        .filter(inv -> inv != null)
                        .anyMatch(inv -> scope.contains(inv.apartmentId)))
                .map(viewService::paymentView).toList();
    }

    @PostMapping("/payments")
    public Map<String, Object> createPayment(@AuthenticationPrincipal AuthUser user, @RequestBody PaymentRequest req) {
        if (req.amount() == null || req.amount().signum() <= 0) {
            throw ApiException.badRequest("Số tiền thanh toán phải lớn hơn 0");
        }
        if (!"CASH".equals(req.paymentMethod()) && !"BANK_TRANSFER".equals(req.paymentMethod())) {
            throw ApiException.badRequest("Phương thức thanh toán không hợp lệ");
        }
        List<AllocationRequest> allocations = req.allocations() == null ? List.of() : req.allocations();
        if (allocations.isEmpty()) {
            throw ApiException.badRequest("Vui lòng phân bổ số tiền cho ít nhất một hóa đơn");
        }
        BigDecimal allocatedTotal = BigDecimal.ZERO;
        for (AllocationRequest a : allocations) {
            if (a.invoiceId() == null || a.amount() == null || a.amount().signum() <= 0) {
                throw ApiException.badRequest("Phân bổ thanh toán không hợp lệ");
            }
            Invoice invoice = invoiceRepository.findById(a.invoiceId())
                    .orElseThrow(() -> ApiException.notFound("Không tìm thấy hóa đơn"));
            if ("CANCELLED".equals(invoice.status) || "DRAFT".equals(invoice.status)) {
                throw ApiException.badRequest("Hóa đơn chưa phát hành hoặc đã hủy không thể thanh toán");
            }
            allocatedTotal = allocatedTotal.add(a.amount());
        }
        if (allocatedTotal.compareTo(req.amount()) > 0) {
            throw ApiException.badRequest("Tổng phân bổ không được lớn hơn số tiền thanh toán");
        }
        Payment payment = new Payment();
        payment.paymentNumber = "PAY-" + LocalDate.now().getYear() + "-" + String.format("%05d",
                paymentRepository.count() + 1);
        payment.paymentMethod = req.paymentMethod();
        payment.amount = req.amount();
        payment.status = "PENDING";
        payment.transactionRef = blankToNull(req.transactionRef());
        payment.paidAt = LocalDateTime.now();
        payment.createdBy = user.id();
        payment.note = req.note();
        paymentRepository.save(payment);
        for (AllocationRequest a : allocations) {
            PaymentAllocation allocation = new PaymentAllocation();
            allocation.id = new PaymentAllocation.PaymentAllocationId(payment.id, a.invoiceId());
            allocation.amount = a.amount();
            allocationRepository.save(allocation);
        }
        auditService.log(user.id(), "Ghi nhận thanh toán", "PAYMENT", payment.id,
                "Tạo thanh toán " + payment.paymentNumber);
        return viewService.paymentView(payment);
    }

    @PatchMapping("/payments/{id}/confirm")
    public Map<String, Object> confirmPayment(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy thanh toán"));
        if (!"PENDING".equals(payment.status)) {
            throw ApiException.badRequest("Chỉ có thể xác nhận thanh toán đang chờ");
        }
        for (PaymentAllocation allocation : allocationRepository.findByIdPaymentId(payment.id)) {
            Invoice invoice = invoiceRepository.findById(allocation.id.invoiceId)
                    .orElseThrow(() -> ApiException.notFound("Không tìm thấy hóa đơn"));
            if ("CANCELLED".equals(invoice.status) || "DRAFT".equals(invoice.status)) {
                throw ApiException.badRequest("Hóa đơn đã hủy hoặc chưa phát hành, không thể xác nhận thanh toán");
            }
        }
        payment.status = "CONFIRMED";
        payment.confirmedBy = user.id();
        payment.confirmedAt = LocalDateTime.now();
        payment.updatedAt = LocalDateTime.now();
        paymentRepository.save(payment);
        for (PaymentAllocation allocation : allocationRepository.findByIdPaymentId(payment.id)) {
            refreshInvoiceStatus(allocation.id.invoiceId);
        }
        auditService.log(user.id(), "Xác nhận thanh toán", "PAYMENT", payment.id,
                "Xác nhận " + payment.paymentNumber);
        return viewService.paymentView(payment);
    }

    @PatchMapping("/payments/{id}/fail")
    public Map<String, Object> failPayment(@AuthenticationPrincipal AuthUser user,
                                           @PathVariable Long id, @RequestBody(required = false) CancelRequest req) {
        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy thanh toán"));
        if (!"PENDING".equals(payment.status)) {
            throw ApiException.badRequest("Chỉ có thể đánh dấu thất bại thanh toán đang chờ");
        }
        payment.status = "FAILED";
        if (req != null && req.reason() != null) payment.note = req.reason();
        payment.updatedAt = LocalDateTime.now();
        paymentRepository.save(payment);
        auditService.log(user.id(), "Thanh toán thất bại", "PAYMENT", payment.id, payment.paymentNumber);
        return viewService.paymentView(payment);
    }

    private void refreshInvoiceStatus(Long invoiceId) {
        Invoice invoice = invoiceRepository.findById(invoiceId).orElse(null);
        if (invoice == null || "CANCELLED".equals(invoice.status)) return;
        BigDecimal paid = allocationRepository.findByIdInvoiceId(invoiceId).stream()
                .filter(a -> {
                    Payment p = paymentRepository.findById(a.id.paymentId).orElse(null);
                    return p != null && "CONFIRMED".equals(p.status);
                })
                .map(a -> Common.nz(a.amount)).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal total = Common.nz(invoice.totalAmount);
        if (paid.compareTo(total) >= 0) {
            invoice.status = "PAID";
        } else if (paid.signum() > 0) {
            invoice.status = "PARTIALLY_PAID";
        } else {
            invoice.status = "ISSUED";
        }
        invoice.updatedAt = LocalDateTime.now();
        invoiceRepository.save(invoice);
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
