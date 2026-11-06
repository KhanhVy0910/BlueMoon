package com.bluemoon.service;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.web.Common;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class ViewService {
    private final ApartmentRepository apartmentRepository;
    private final BuildingRepository buildingRepository;
    private final FloorRepository floorRepository;
    private final ResidentRepository residentRepository;
    private final InvoiceRepository invoiceRepository;
    private final BillingPeriodRepository periodRepository;
    private final PaymentRepository paymentRepository;
    private final VehicleRepository vehicleRepository;
    private final FacilityRepository facilityRepository;

    public ViewService(ApartmentRepository apartmentRepository,
                       BuildingRepository buildingRepository,
                       FloorRepository floorRepository,
                       ResidentRepository residentRepository,
                       InvoiceRepository invoiceRepository,
                       BillingPeriodRepository periodRepository,
                       PaymentRepository paymentRepository,
                       VehicleRepository vehicleRepository,
                       FacilityRepository facilityRepository) {
        this.apartmentRepository = apartmentRepository;
        this.buildingRepository = buildingRepository;
        this.floorRepository = floorRepository;
        this.residentRepository = residentRepository;
        this.invoiceRepository = invoiceRepository;
        this.periodRepository = periodRepository;
        this.paymentRepository = paymentRepository;
        this.vehicleRepository = vehicleRepository;
        this.facilityRepository = facilityRepository;
    }

    public BigDecimal apartmentDebt(Long apartmentId) {
        BigDecimal total = BigDecimal.ZERO;
        for (Invoice i : invoiceRepository.findByApartmentIdOrderByIssuedAtDesc(apartmentId)) {
            if ("CANCELLED".equals(i.status)) continue;
            total = total.add(Common.nz(i.totalAmount).subtract(Common.nz(i.paidAmount)));
        }
        return total.max(BigDecimal.ZERO);
    }

    public Map<String, Object> apartmentView(Apartment a) {
        Building b = buildingRepository.findById(a.buildingId).orElse(null);
        Floor f = floorRepository.findById(a.floorId).orElse(null);
        Resident owner = a.ownerId == null ? null : residentRepository.findById(a.ownerId).orElse(null);
        long residentCount = residentRepository.countByApartmentIdAndStatus(a.id, "ACTIVE");
        return Common.map(
                "id", a.id, "code", a.code, "buildingId", a.buildingId,
                "buildingCode", b == null ? "" : b.code, "buildingName", b == null ? "" : b.name,
                "floorId", a.floorId, "floorNumber", f == null ? null : f.floorNumber,
                "area", a.area, "type", a.type, "status", a.status,
                "ownerId", a.ownerId, "ownerName", owner == null ? "Chưa có chủ sở hữu" : owner.fullName,
                "residentCount", residentCount, "debt", apartmentDebt(a.id),
                "createdAt", a.createdAt);
    }

    public Map<String, Object> residentView(Resident r) {
        Apartment a = r.apartmentId == null ? null : apartmentRepository.findById(r.apartmentId).orElse(null);
        Building b = a == null ? null : buildingRepository.findById(a.buildingId).orElse(null);
        return Common.map(
                "id", r.id, "code", r.code, "fullName", r.fullName, "phone", r.phone, "email", r.email,
                "apartmentId", r.apartmentId, "apartmentCode", a == null ? "" : a.code,
                "buildingCode", b == null ? "" : b.code, "buildingName", b == null ? "" : b.name,
                "relationship", r.relationship, "startDate", r.startDate, "endDate", r.endDate,
                "status", r.status, "createdAt", r.createdAt);
    }

    public Map<String, Object> invoiceView(Invoice i) {
        Apartment a = apartmentRepository.findById(i.apartmentId).orElse(null);
        BillingPeriod p = periodRepository.findById(i.periodId).orElse(null);
        BigDecimal total = Common.nz(i.totalAmount);
        BigDecimal paid = Common.nz(i.paidAmount);
        BigDecimal debt = total.subtract(paid).max(BigDecimal.ZERO);
        return Common.map(
                "id", i.id, "code", i.code, "apartmentId", i.apartmentId,
                "apartmentCode", a == null ? "" : a.code, "buildingId", a == null ? null : a.buildingId,
                "periodId", i.periodId, "periodName", p == null ? "" : p.name,
                "issuedAt", i.issuedAt, "dueDate", i.dueDate, "status", i.status,
                "totalAmount", total, "paidAmount", paid, "debt", debt,
                "overdueDays", debt.signum() > 0 ? Common.overdueDays(i.dueDate) : 0,
                "note", i.note);
    }

    public Map<String, Object> paymentView(Payment p) {
        Invoice i = invoiceRepository.findById(p.invoiceId).orElse(null);
        Apartment a = apartmentRepository.findById(p.apartmentId).orElse(null);
        return Common.map(
                "id", p.id, "code", p.code, "invoiceId", p.invoiceId,
                "invoiceCode", i == null ? "" : i.code, "apartmentId", p.apartmentId,
                "apartmentCode", a == null ? "" : a.code, "buildingId", a == null ? null : a.buildingId,
                "amount", p.amount, "method", p.method, "paidAt", p.paidAt,
                "recordedBy", p.recordedBy, "status", p.status, "note", p.note);
    }

    public Map<String, Object> vehicleView(Vehicle v) {
        Apartment a = apartmentRepository.findById(v.apartmentId).orElse(null);
        Building b = a == null ? null : buildingRepository.findById(a.buildingId).orElse(null);
        return Common.map(
                "id", v.id, "plateNumber", v.plateNumber, "vehicleType", v.vehicleType,
                "apartmentId", v.apartmentId, "apartmentCode", a == null ? "" : a.code,
                "buildingCode", b == null ? "" : b.code, "ownerName", v.ownerName,
                "cardCode", v.cardCode, "slot", v.slot, "registeredAt", v.registeredAt, "status", v.status);
    }

    public Map<String, Object> facilityView(Facility f) {
        Building b = buildingRepository.findById(f.buildingId).orElse(null);
        return Common.map(
                "id", f.id, "code", f.code, "name", f.name, "buildingId", f.buildingId,
                "buildingCode", b == null ? "" : b.code, "location", f.location,
                "installedAt", f.installedAt, "lastCheckAt", f.lastCheckAt,
                "nextMaintenanceAt", f.nextMaintenanceAt, "status", f.status,
                "manufacturer", f.manufacturer);
    }

    public Map<String, Object> scheduleView(MaintenanceSchedule s) {
        Facility f = facilityRepository.findById(s.facilityId).orElse(null);
        Building b = f == null ? null : buildingRepository.findById(f.buildingId).orElse(null);
        return Common.map(
                "id", s.id, "facilityId", s.facilityId,
                "facilityName", f == null ? "" : f.name, "facilityCode", f == null ? "" : f.code,
                "buildingCode", b == null ? "" : b.code, "title", s.title,
                "scheduledAt", s.scheduledAt, "assignedTo", s.assignedTo, "status", s.status,
                "priority", s.priority, "result", s.result, "cost", s.cost,
                "materials", s.materials, "completedAt", s.completedAt);
    }

    public Map<String, Object> userView(UserAccount u) {
        return Common.map(
                "id", u.id, "username", u.username, "email", u.email, "fullName", u.fullName,
                "phone", u.phone, "role", u.role, "department", u.department,
                "status", u.status, "residentId", u.residentId, "createdAt", u.createdAt,
                "lastLoginAt", u.lastLoginAt, "hasCompletedOnboarding", u.hasCompletedOnboarding);
    }

    public Map<String, Object> requestView(MaintenanceRequest r) {
        Apartment a = r.apartmentId == null ? null : apartmentRepository.findById(r.apartmentId).orElse(null);
        Building b = a == null ? null : buildingRepository.findById(a.buildingId).orElse(null);
        long commentCount = 0;
        return Common.map(
                "id", r.id, "code", r.code, "title", r.title, "description", r.description,
                "apartmentId", r.apartmentId, "apartmentCode", a == null ? "" : a.code,
                "buildingCode", b == null ? "" : b.code, "createdBy", r.createdBy,
                "residentName", r.residentName, "category", r.category, "priority", r.priority,
                "status", r.status, "assignedTo", r.assignedTo, "location", r.location,
                "dueDate", r.dueDate, "createdAt", r.createdAt, "completedAt", r.completedAt,
                "rating", r.rating, "ratingComment", r.ratingComment,
                "overdue", r.dueDate != null && r.dueDate.isBefore(java.time.LocalDateTime.now())
                        && !"COMPLETED".equals(r.status) && !"REJECTED".equals(r.status));
    }

    public Map<String, Object> buildingStats(Building b) {
        List<Apartment> apartments = apartmentRepository.findByBuildingId(b.id);
        long occupied = apartments.stream().filter(a -> "OCCUPIED".equals(a.status)).count();
        long vacant = apartments.stream().filter(a -> "VACANT".equals(a.status)).count();
        long maintenance = apartments.stream().filter(a -> "MAINTENANCE".equals(a.status)).count();
        long floors = floorRepository.findByBuildingIdOrderByFloorNumberAsc(b.id).size();
        BigDecimal debt = BigDecimal.ZERO;
        for (Apartment a : apartments) {
            debt = debt.add(apartmentDebt(a.id));
        }
        return Common.map(
                "id", b.id, "code", b.code, "name", b.name, "address", b.address,
                "status", b.status, "floors", floors, "apartmentCount", apartments.size(),
                "occupied", occupied, "vacant", vacant, "maintenance", maintenance,
                "debt", debt, "createdAt", b.createdAt);
    }

    public BigDecimal percent(long part, long total) {
        if (total == 0) return BigDecimal.ZERO;
        return BigDecimal.valueOf(part * 100.0 / total).setScale(1, RoundingMode.HALF_UP);
    }
}
