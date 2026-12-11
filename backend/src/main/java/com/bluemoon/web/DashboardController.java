package com.bluemoon.web;

import com.bluemoon.domain.Apartment;
import com.bluemoon.domain.Invoice;
import com.bluemoon.repo.*;
import com.bluemoon.service.ViewService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
public class DashboardController {
    private final ApartmentRepository apartmentRepository;
    private final ResidentRepository residentRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final MaintenanceRequestRepository maintenanceRepository;
    private final MeterReadingRepository readingRepository;
    private final ViewService viewService;

    public DashboardController(ApartmentRepository apartmentRepository, ResidentRepository residentRepository,
                               InvoiceRepository invoiceRepository, PaymentRepository paymentRepository,
                               MaintenanceRequestRepository maintenanceRepository,
                               MeterReadingRepository readingRepository, ViewService viewService) {
        this.apartmentRepository = apartmentRepository;
        this.residentRepository = residentRepository;
        this.invoiceRepository = invoiceRepository;
        this.paymentRepository = paymentRepository;
        this.maintenanceRepository = maintenanceRepository;
        this.readingRepository = readingRepository;
        this.viewService = viewService;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        long apartments = apartmentRepository.count();
        long occupied = apartmentRepository.countByStatus("OCCUPIED");
        long vacant = apartmentRepository.countByStatus("VACANT");
        long maintenance = apartmentRepository.countByStatus("MAINTENANCE");
        long residents = residentRepository.count();
        List<Invoice> invoices = invoiceRepository.findAll();
        BigDecimal total = BigDecimal.ZERO;
        BigDecimal paid = BigDecimal.ZERO;
        long unpaid = 0;
        long overdue = 0;
        for (Invoice i : invoices) {
            if ("CANCELLED".equals(i.status) || "DRAFT".equals(i.status)) continue;
            BigDecimal itemTotal = Common.nz(i.totalAmount);
            BigDecimal itemPaid = viewService.invoicePaid(i.id);
            total = total.add(itemTotal);
            paid = paid.add(itemPaid);
            if (itemTotal.subtract(itemPaid).signum() > 0) {
                unpaid++;
                if (i.dueDate != null && i.dueDate.isBefore(LocalDate.now())) overdue++;
            }
        }
        List<Apartment> debtApartments = apartmentRepository.findAllByOrderByApartmentCodeAsc().stream()
                .filter(a -> viewService.apartmentDebt(a.id).signum() > 0).toList();
        return Common.map(
                "apartments", apartments, "occupied", occupied, "vacant", vacant,
                "maintenanceApartments", maintenance, "residents", residents,
                "invoiceTotal", total, "invoicePaid", paid,
                "debt", total.subtract(paid).max(BigDecimal.ZERO),
                "unpaidInvoices", unpaid, "overdueInvoices", overdue,
                "pendingPayments", paymentRepository.countByStatus("PENDING"),
                "pendingMaintenance", maintenanceRepository.findByStatus("PENDING").size(),
                "inProgressMaintenance", maintenanceRepository.findByStatus("IN_PROGRESS").size(),
                "pendingReadings", readingRepository.countByStatus("PENDING"),
                "debtApartmentCount", debtApartments.size(),
                "recentInvoices", invoiceRepository.findAllByOrderByCreatedAtDesc().stream()
                        .limit(5).map(viewService::invoiceView).toList());
    }
}
