package com.bluemoon.web;

import com.bluemoon.domain.Apartment;
import com.bluemoon.domain.BillingPeriod;
import com.bluemoon.domain.Invoice;
import com.bluemoon.repo.ApartmentRepository;
import com.bluemoon.repo.BillingPeriodRepository;
import com.bluemoon.repo.InvoiceRepository;
import com.bluemoon.service.ViewService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reports")
@PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
public class ReportController {
    private final BillingPeriodRepository periodRepository;
    private final InvoiceRepository invoiceRepository;
    private final ApartmentRepository apartmentRepository;
    private final ViewService viewService;

    public ReportController(BillingPeriodRepository periodRepository, InvoiceRepository invoiceRepository,
                            ApartmentRepository apartmentRepository, ViewService viewService) {
        this.periodRepository = periodRepository;
        this.invoiceRepository = invoiceRepository;
        this.apartmentRepository = apartmentRepository;
        this.viewService = viewService;
    }

    @GetMapping
    public Map<String, Object> report(@RequestParam(required = false) Long billingPeriodId) {
        List<BillingPeriod> periods = periodRepository.findAllByOrderByStartDateDesc();
        List<Map<String, Object>> byPeriod = new ArrayList<>();
        for (BillingPeriod p : periods) {
            List<Invoice> invoices = invoiceRepository.findByBillingPeriodId(p.id);
            BigDecimal total = BigDecimal.ZERO;
            BigDecimal paid = BigDecimal.ZERO;
            long count = 0;
            for (Invoice i : invoices) {
                if ("CANCELLED".equals(i.status) || "DRAFT".equals(i.status)) continue;
                count++;
                total = total.add(Common.nz(i.totalAmount));
                paid = paid.add(viewService.invoicePaid(i.id));
            }
            byPeriod.add(Common.map("periodId", p.id, "code", p.code, "name", p.name,
                    "status", p.status, "invoiceCount", count, "totalAmount", total,
                    "paidAmount", paid, "debt", total.subtract(paid).max(BigDecimal.ZERO)));
        }
        List<Invoice> scope = billingPeriodId == null
                ? invoiceRepository.findAll()
                : invoiceRepository.findByBillingPeriodId(billingPeriodId);
        Map<String, Long> statusCounts = new LinkedHashMap<>();
        for (Invoice i : scope) {
            statusCounts.merge(i.status, 1L, Long::sum);
        }
        List<Map<String, Object>> debts = new ArrayList<>();
        for (Apartment a : apartmentRepository.findAllByOrderByApartmentCodeAsc()) {
            BigDecimal debt = viewService.apartmentDebt(a.id);
            if (debt.signum() > 0) {
                debts.add(viewService.apartmentView(a));
            }
        }
        Map<String, Object> result = Common.map("periods", byPeriod, "statusCounts", statusCounts,
                "debts", debts, "apartmentCount", apartmentRepository.count());
        return result;
    }
}
