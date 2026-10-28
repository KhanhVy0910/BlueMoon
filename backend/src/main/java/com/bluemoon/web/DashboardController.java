package com.bluemoon.web;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.service.ViewService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.*;

@RestController
@RequestMapping("/api")
public class DashboardController {
    private final ApartmentRepository apartmentRepository;
    private final BuildingRepository buildingRepository;
    private final ResidentRepository residentRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final MaintenanceRequestRepository requestRepository;
    private final AnnouncementRepository announcementRepository;
    private final MaintenanceScheduleRepository scheduleRepository;
    private final MeterReadingRepository meterReadingRepository;
    private final BillingPeriodRepository periodRepository;
    private final ViewService viewService;

    public DashboardController(ApartmentRepository apartmentRepository, BuildingRepository buildingRepository,
                               ResidentRepository residentRepository, InvoiceRepository invoiceRepository,
                               PaymentRepository paymentRepository, MaintenanceRequestRepository requestRepository,
                               AnnouncementRepository announcementRepository,
                               MaintenanceScheduleRepository scheduleRepository,
                               MeterReadingRepository meterReadingRepository,
                               BillingPeriodRepository periodRepository, ViewService viewService) {
        this.apartmentRepository = apartmentRepository;
        this.buildingRepository = buildingRepository;
        this.residentRepository = residentRepository;
        this.invoiceRepository = invoiceRepository;
        this.paymentRepository = paymentRepository;
        this.requestRepository = requestRepository;
        this.announcementRepository = announcementRepository;
        this.scheduleRepository = scheduleRepository;
        this.meterReadingRepository = meterReadingRepository;
        this.periodRepository = periodRepository;
        this.viewService = viewService;
    }

    @GetMapping("/dashboard")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT','TECHNICIAN','SECURITY')")
    public Map<String, Object> dashboard(@RequestParam(required = false) Long buildingId) {
        List<Apartment> apartments = buildingId == null ? apartmentRepository.findAll()
                : apartmentRepository.findByBuildingId(buildingId);
        Set<Long> apartmentIds = new HashSet<>();
        for (Apartment a : apartments) apartmentIds.add(a.id);
        long occupied = apartments.stream().filter(a -> "OCCUPIED".equals(a.status)).count();
        long vacant = apartments.stream().filter(a -> "VACANT".equals(a.status)).count();
        long maintenance = apartments.stream().filter(a -> "MAINTENANCE".equals(a.status)).count();
        long residents = residentRepository.findAll().stream()
                .filter(r -> r.apartmentId != null && apartmentIds.contains(r.apartmentId))
                .filter(r -> "ACTIVE".equals(r.status)).count();

        List<Invoice> invoices = invoiceRepository.findAll().stream()
                .filter(i -> apartmentIds.contains(i.apartmentId)).toList();
        List<Payment> payments = paymentRepository.findAll().stream()
                .filter(p -> apartmentIds.contains(p.apartmentId)).toList();
        BigDecimal totalDebt = invoices.stream()
                .filter(i -> !"CANCELLED".equals(i.status))
                .map(i -> Common.nz(i.totalAmount).subtract(Common.nz(i.paidAmount)).max(BigDecimal.ZERO))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        YearMonth current = YearMonth.now();
        BigDecimal collectedThisMonth = payments.stream()
                .filter(p -> YearMonth.from(p.paidAt).equals(current))
                .map(p -> Common.nz(p.amount)).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal previousCollected = payments.stream()
                .filter(p -> YearMonth.from(p.paidAt).equals(current.minusMonths(1)))
                .map(p -> Common.nz(p.amount)).reduce(BigDecimal.ZERO, BigDecimal::add);

        List<MaintenanceRequest> requests = requestRepository.findAll().stream()
                .filter(r -> r.apartmentId == null || apartmentIds.contains(r.apartmentId)).toList();
        long openRequests = requests.stream().filter(r -> List.of("NEW", "RECEIVED", "PROCESSING").contains(r.status)).count();
        long urgent = requests.stream().filter(r -> "URGENT".equals(r.priority)
                && List.of("NEW", "RECEIVED", "PROCESSING").contains(r.status)).count();

        LocalDateTime now = LocalDateTime.now();
        long overdueMaintenance = scheduleRepository.findAll().stream()
                .filter(s -> "SCHEDULED".equals(s.status) && s.scheduledAt.isBefore(now)).count();
        long dueSoon = scheduleRepository.findAll().stream()
                .filter(s -> "SCHEDULED".equals(s.status) && !s.scheduledAt.isBefore(now)
                        && s.scheduledAt.isBefore(now.plusDays(7))).count();

        List<Map<String, Object>> monthly = new ArrayList<>();
        List<String> labels = new ArrayList<>();
        List<BigDecimal> revenueSeries = new ArrayList<>();
        List<BigDecimal> costSeries = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = current.minusMonths(i);
            BigDecimal revenue = payments.stream().filter(p -> YearMonth.from(p.paidAt).equals(ym))
                    .map(p -> Common.nz(p.amount)).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal required = invoices.stream().filter(inv -> YearMonth.from(inv.issuedAt).equals(ym))
                    .filter(inv -> !"CANCELLED".equals(inv.status))
                    .map(inv -> Common.nz(inv.totalAmount)).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal maintenanceCost = scheduleRepository.findAll().stream()
                    .filter(s -> "COMPLETED".equals(s.status) && s.completedAt != null
                            && YearMonth.from(s.completedAt).equals(ym))
                    .map(s -> Common.nz(s.cost)).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal cost = maintenanceCost.add(required.multiply(BigDecimal.valueOf(0.28)));
            labels.add("T" + String.format("%02d", ym.getMonthValue()));
            revenueSeries.add(revenue);
            costSeries.add(cost);
            monthly.add(Common.map("label", "T" + String.format("%02d", ym.getMonthValue()),
                    "revenue", revenue, "cost", cost));
        }

        List<Map<String, Object>> debtByBuilding = new ArrayList<>();
        BigDecimal grandDebt = totalDebt;
        for (Building b : buildingRepository.findAll().stream().sorted(Comparator.comparing(x -> x.code)).toList()) {
            BigDecimal debt = BigDecimal.ZERO;
            long count = 0;
            for (Apartment a : apartmentRepository.findByBuildingId(b.id)) {
                BigDecimal d = viewService.apartmentDebt(a.id);
                if (d.signum() > 0) count++;
                debt = debt.add(d);
            }
            double percent = grandDebt.signum() == 0 ? 0 : debt.doubleValue() * 100 / grandDebt.doubleValue();
            debtByBuilding.add(Common.map("id", b.id, "code", b.code, "name", b.name,
                    "debt", debt, "apartments", count, "percent", Math.round(percent * 10.0) / 10.0));
        }

        List<Map<String, Object>> recentRequests = requests.stream()
                .sorted(Comparator.comparing((MaintenanceRequest r) -> r.createdAt).reversed())
                .limit(6).map(viewService::requestView).toList();

        List<Announcement> announcements = announcementRepository
                .findByStatusOrderByPublishedAtDesc("PUBLISHED").stream().limit(4).toList();

        List<Map<String, Object>> tasks = new ArrayList<>();
        long overdueInvoices = invoices.stream().filter(i -> !"CANCELLED".equals(i.status)
                && i.dueDate.isBefore(LocalDate.now())
                && Common.nz(i.totalAmount).compareTo(Common.nz(i.paidAmount)) > 0).count();
        if (overdueInvoices > 0) {
            tasks.add(Common.map("priority", "HIGH", "title", "Hóa đơn quá hạn cần xử lý",
                    "subject", overdueInvoices + " hóa đơn đã quá hạn thanh toán",
                    "due", "Hôm nay", "link", "/admin/invoices?status=OVERDUE"));
        }
        if (urgent > 0) {
            tasks.add(Common.map("priority", "URGENT", "title", "Yêu cầu sửa chữa khẩn cấp",
                    "subject", urgent + " yêu cầu khẩn cấp chưa hoàn thành",
                    "due", "Trong 24 giờ", "link", "/admin/requests?priority=URGENT"));
        }
        long newRequests = requests.stream().filter(r -> "NEW".equals(r.status)).count();
        if (newRequests > 0) {
            tasks.add(Common.map("priority", "NORMAL", "title", "Yêu cầu chưa được tiếp nhận",
                    "subject", newRequests + " yêu cầu mới đang chờ phân công",
                    "due", "Hôm nay", "link", "/admin/requests?status=NEW"));
        }
        if (overdueMaintenance > 0) {
            tasks.add(Common.map("priority", "HIGH", "title", "Lịch bảo trì quá hạn",
                    "subject", overdueMaintenance + " công việc bảo trì đã quá hạn",
                    "due", "Cần xử lý", "link", "/admin/maintenance"));
        }
        BillingPeriod currentPeriod = periodRepository.findAll().stream()
                .filter(p -> !p.startDate.isAfter(LocalDate.now()))
                .max(Comparator.comparing(p -> p.startDate)).orElse(null);
        if (currentPeriod != null) {
            long missingMeters = apartments.stream().filter(a -> "OCCUPIED".equals(a.status))
                    .filter(a -> meterReadingRepository
                            .findByApartmentIdAndPeriodIdAndMeterType(a.id, currentPeriod.id, "ELECTRIC").isEmpty())
                    .count();
            if (missingMeters > 0) {
                tasks.add(Common.map("priority", "NORMAL", "title", "Chỉ số điện nước chưa ghi nhận",
                        "subject", missingMeters + " căn hộ chưa có chỉ số kỳ " + currentPeriod.name,
                        "due", "Trước ngày chốt kỳ", "link", "/admin/finance/meter-readings"));
            }
        }

        return Common.map(
                "totalApartments", apartments.size(), "occupiedApartments", occupied,
                "vacantApartments", vacant, "maintenanceApartments", maintenance,
                "occupancyRate", viewService.percent(occupied, apartments.size()),
                "totalResidents", residents,
                "collectedThisMonth", collectedThisMonth, "previousCollected", previousCollected,
                "totalDebt", totalDebt,
                "openRequests", openRequests, "urgentRequests", urgent,
                "newRequests", newRequests, "overdueMaintenance", overdueMaintenance,
                "dueSoonMaintenance", dueSoon,
                "monthly", monthly, "labels", labels, "revenueSeries", revenueSeries, "costSeries", costSeries,
                "debtByBuilding", debtByBuilding, "recentRequests", recentRequests,
                "announcements", announcements, "tasks", tasks,
                "apartmentStatus", Common.map("occupied", occupied, "vacant", vacant, "maintenance", maintenance),
                "currentPeriod", currentPeriod);
    }
}
