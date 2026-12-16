package com.bluemoon.service;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.web.Common;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class ViewService {
    private final ApartmentRepository apartmentRepository;
    private final BuildingRepository buildingRepository;
    private final FloorRepository floorRepository;
    private final ResidentRepository residentRepository;
    private final HouseholdRepository householdRepository;
    private final ResidentApartmentRelationRepository relationRepository;
    private final InvoiceRepository invoiceRepository;
    private final InvoiceItemRepository invoiceItemRepository;
    private final FeeTypeRepository feeTypeRepository;
    private final BillingPeriodRepository periodRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentAllocationRepository allocationRepository;
    private final MeterRepository meterRepository;
    private final MeterReadingRepository meterReadingRepository;
    private final VehicleRepository vehicleRepository;
    private final VehicleRegistrationRepository vehicleRegistrationRepository;
    private final AccessCardRepository accessCardRepository;
    private final CardAssignmentRepository cardAssignmentRepository;
    private final AnnouncementRecipientRepository recipientRepository;
    private final RoleRepository roleRepository;

    public ViewService(ApartmentRepository apartmentRepository,
                       BuildingRepository buildingRepository,
                       FloorRepository floorRepository,
                       ResidentRepository residentRepository,
                       HouseholdRepository householdRepository,
                       ResidentApartmentRelationRepository relationRepository,
                       InvoiceRepository invoiceRepository,
                       InvoiceItemRepository invoiceItemRepository,
                       FeeTypeRepository feeTypeRepository,
                       BillingPeriodRepository periodRepository,
                       PaymentRepository paymentRepository,
                       PaymentAllocationRepository allocationRepository,
                       MeterRepository meterRepository,
                       MeterReadingRepository meterReadingRepository,
                       VehicleRepository vehicleRepository,
                       VehicleRegistrationRepository vehicleRegistrationRepository,
                       AccessCardRepository accessCardRepository,
                       CardAssignmentRepository cardAssignmentRepository,
                       AnnouncementRecipientRepository recipientRepository,
                       RoleRepository roleRepository) {
        this.apartmentRepository = apartmentRepository;
        this.buildingRepository = buildingRepository;
        this.floorRepository = floorRepository;
        this.residentRepository = residentRepository;
        this.householdRepository = householdRepository;
        this.relationRepository = relationRepository;
        this.invoiceRepository = invoiceRepository;
        this.invoiceItemRepository = invoiceItemRepository;
        this.feeTypeRepository = feeTypeRepository;
        this.periodRepository = periodRepository;
        this.paymentRepository = paymentRepository;
        this.allocationRepository = allocationRepository;
        this.meterRepository = meterRepository;
        this.meterReadingRepository = meterReadingRepository;
        this.vehicleRepository = vehicleRepository;
        this.vehicleRegistrationRepository = vehicleRegistrationRepository;
        this.accessCardRepository = accessCardRepository;
        this.cardAssignmentRepository = cardAssignmentRepository;
        this.recipientRepository = recipientRepository;
        this.roleRepository = roleRepository;
    }

    public BigDecimal invoicePaid(Long invoiceId) {
        return allocationRepository.findByIdInvoiceId(invoiceId).stream()
                .filter(a -> paymentRepository.findById(a.id.paymentId)
                        .map(p -> "CONFIRMED".equals(p.status)).orElse(false))
                .map(a -> Common.nz(a.amount)).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public BigDecimal apartmentDebt(Long apartmentId) {
        BigDecimal total = BigDecimal.ZERO;
        for (Invoice i : invoiceRepository.findByApartmentIdOrderByCreatedAtDesc(apartmentId)) {
            if ("CANCELLED".equals(i.status) || "DRAFT".equals(i.status)) continue;
            total = total.add(Common.nz(i.totalAmount).subtract(invoicePaid(i.id)));
        }
        return total.max(BigDecimal.ZERO);
    }

    public Map<String, Object> userView(UserAccount u) {
        Role role = u.roleId == null ? null : roleRepository.findById(u.roleId).orElse(null);
        Resident linked = residentRepository.findByUserId(u.id).orElse(null);
        String approvalStatus = u.approvalStatus == null ? "APPROVED" : u.approvalStatus;
        Map<String, Object> matchedResident = "PENDING".equals(approvalStatus) ? matchResidentForPendingUser(u) : null;
        return Common.map(
                "id", u.id, "username", u.username, "email", u.email, "fullName", u.fullName,
                "phone", u.phone, "role", role == null ? "" : role.code,
                "roleId", u.roleId, "isLocked", u.locked,
                "approvalStatus", approvalStatus,
                "requestedApartmentCode", u.requestedApartmentCode,
                "requestedIdNumber", u.requestedIdNumber,
                "rejectionReason", u.rejectionReason,
                "approvedBy", u.approvedBy, "approvedAt", u.approvedAt,
                "residentId", linked == null ? null : linked.id,
                "residentCode", linked == null ? null : linked.residentCode,
                "residentName", linked == null ? null : linked.fullName,
                "matchedResident", matchedResident,
                "hasCompletedOnboarding", u.hasCompletedOnboarding,
                "createdAt", u.createdAt, "lastLoginAt", u.lastLoginAt);
    }

    private Map<String, Object> matchResidentForPendingUser(UserAccount u) {
        Resident matched = null;
        if (u.requestedIdNumber != null && !u.requestedIdNumber.isBlank()) {
            matched = residentRepository.findByIdNumber(u.requestedIdNumber.trim()).orElse(null);
        }
        if (matched == null) {
            for (Resident r : residentRepository.findAllByOrderByFullNameAsc()) {
                boolean phoneMatch = u.phone != null && !u.phone.isBlank()
                        && r.phone != null && u.phone.trim().equals(r.phone.trim());
                boolean emailMatch = u.email != null && !u.email.isBlank()
                        && r.email != null && u.email.trim().equalsIgnoreCase(r.email.trim());
                if (phoneMatch || emailMatch) {
                    matched = r;
                    break;
                }
            }
        }
        if (matched == null) return null;

        Household h = matched.householdId == null ? null : householdRepository.findById(matched.householdId).orElse(null);
        Apartment a = h == null ? null : apartmentRepository.findById(h.apartmentId).orElse(null);
        String apartmentCode = a == null ? "" : a.apartmentCode;

        List<String> warnings = new ArrayList<>();
        if (matched.userId != null) {
            warnings.add("Hồ sơ cư dân này đã được liên kết với một tài khoản khác");
        }
        if (u.phone != null && !u.phone.isBlank() && matched.phone != null && !matched.phone.isBlank()
                && !u.phone.trim().equals(matched.phone.trim())) {
            warnings.add("SĐT đăng ký khác hồ sơ cư dân (" + matched.phone + ")");
        }
        if (u.email != null && !u.email.isBlank() && matched.email != null && !matched.email.isBlank()
                && !u.email.trim().equalsIgnoreCase(matched.email.trim())) {
            warnings.add("Email đăng ký khác hồ sơ cư dân (" + matched.email + ")");
        }
        if (u.requestedApartmentCode != null && !u.requestedApartmentCode.isBlank()
                && !apartmentCode.isBlank()
                && !u.requestedApartmentCode.trim().equalsIgnoreCase(apartmentCode)) {
            warnings.add("Mã căn hộ khai báo khác hồ sơ cư dân (" + apartmentCode + ")");
        }

        return Common.map(
                "id", matched.id, "residentCode", matched.residentCode,
                "fullName", matched.fullName, "idNumber", matched.idNumber,
                "phone", matched.phone, "email", matched.email,
                "apartmentCode", apartmentCode,
                "alreadyLinked", matched.userId != null,
                "warnings", warnings);
    }

    public Map<String, Object> buildingView(Building b) {
        List<Floor> floors = floorRepository.findByBuildingIdOrderByFloorNumberAsc(b.id);
        long apartmentCount = floors.stream().mapToLong(f -> apartmentRepository.findByFloorId(f.id).size()).sum();
        long occupied = 0;
        BigDecimal debt = BigDecimal.ZERO;
        for (Floor f : floors) {
            for (Apartment a : apartmentRepository.findByFloorId(f.id)) {
                if ("OCCUPIED".equals(a.status)) occupied++;
                debt = debt.add(apartmentDebt(a.id));
            }
        }
        return Common.map(
                "id", b.id, "code", b.code, "name", b.name, "status", b.status, "note", b.note,
                "floorCount", floors.size(), "apartmentCount", apartmentCount,
                "occupied", occupied, "vacant", apartmentCount - occupied,
                "debt", debt, "createdAt", b.createdAt);
    }

    public Map<String, Object> floorView(Floor f) {
        Building b = buildingRepository.findById(f.buildingId).orElse(null);
        List<Apartment> apartments = apartmentRepository.findByFloorId(f.id);
        return Common.map(
                "id", f.id, "buildingId", f.buildingId,
                "buildingCode", b == null ? "" : b.code, "buildingName", b == null ? "" : b.name,
                "floorNumber", f.floorNumber, "status", f.status,
                "apartmentCount", apartments.size(),
                "occupied", apartments.stream().filter(a -> "OCCUPIED".equals(a.status)).count());
    }

    public Map<String, Object> apartmentView(Apartment a) {
        Floor f = floorRepository.findById(a.floorId).orElse(null);
        Building b = f == null ? null : buildingRepository.findById(f.buildingId).orElse(null);
        Household household = householdRepository.findByApartmentIdAndStatus(a.id, "ACTIVE").orElse(null);
        Resident head = null;
        if (household != null) {
            head = residentRepository.findByHouseholdId(household.id).stream()
                    .filter(r -> "HEAD".equals(r.relationshipToHead)).findFirst().orElse(null);
        }
        long residentCount = household == null ? 0 : residentRepository.findByHouseholdId(household.id).size();
        return Common.map(
                "id", a.id, "apartmentCode", a.apartmentCode, "code", a.apartmentCode,
                "floorId", a.floorId, "floorNumber", f == null ? null : f.floorNumber,
                "buildingId", b == null ? null : b.id,
                "buildingCode", b == null ? "" : b.code, "buildingName", b == null ? "" : b.name,
                "area", a.area, "apartmentType", a.apartmentType, "type", a.apartmentType,
                "status", a.status, "note", a.note,
                "householdId", household == null ? null : household.id,
                "householdCode", household == null ? "" : household.householdCode,
                "headName", head == null ? "" : head.fullName,
                "residentCount", residentCount, "debt", apartmentDebt(a.id),
                "createdAt", a.createdAt);
    }

    public Map<String, Object> householdView(Household h) {
        Apartment a = apartmentRepository.findById(h.apartmentId).orElse(null);
        List<Resident> members = residentRepository.findByHouseholdId(h.id);
        Resident head = members.stream().filter(r -> "HEAD".equals(r.relationshipToHead)).findFirst().orElse(null);
        return Common.map(
                "id", h.id, "householdCode", h.householdCode, "apartmentId", h.apartmentId,
                "apartmentCode", a == null ? "" : a.apartmentCode, "status", h.status,
                "headName", head == null ? "" : head.fullName, "memberCount", members.size(),
                "createdAt", h.createdAt);
    }

    public Map<String, Object> residentView(Resident r) {
        Household h = r.householdId == null ? null : householdRepository.findById(r.householdId).orElse(null);
        Apartment a = h == null ? null : apartmentRepository.findById(h.apartmentId).orElse(null);
        List<ResidentApartmentRelation> relations = relationRepository.findByResidentIdAndStatus(r.id, "ACTIVE");
        String relatedApartments = relations.stream()
                .map(rel -> apartmentRepository.findById(rel.apartmentId).map(ap -> ap.apartmentCode).orElse(""))
                .filter(s -> !s.isEmpty()).reduce((x, y) -> x + ", " + y).orElse("");
        return Common.map(
                "id", r.id, "residentCode", r.residentCode, "code", r.residentCode,
                "userId", r.userId, "householdId", r.householdId,
                "householdCode", h == null ? "" : h.householdCode,
                "apartmentId", a == null ? null : a.id,
                "apartmentCode", a == null ? "" : a.apartmentCode,
                "fullName", r.fullName, "dob", r.dob, "gender", r.gender,
                "idNumber", r.idNumber, "phone", r.phone, "email", r.email,
                "relationshipToHead", r.relationshipToHead, "relationship", r.relationshipToHead,
                "residenceType", r.residenceType, "status", r.status,
                "relatedApartments", relatedApartments,
                "createdAt", r.createdAt);
    }

    public Map<String, Object> relationView(ResidentApartmentRelation rel) {
        Resident r = residentRepository.findById(rel.residentId).orElse(null);
        Apartment a = apartmentRepository.findById(rel.apartmentId).orElse(null);
        return Common.map(
                "id", rel.id, "residentId", rel.residentId,
                "residentName", r == null ? "" : r.fullName,
                "residentCode", r == null ? "" : r.residentCode,
                "apartmentId", rel.apartmentId, "apartmentCode", a == null ? "" : a.apartmentCode,
                "relationshipType", rel.relationshipType, "startDate", rel.startDate,
                "endDate", rel.endDate, "status", rel.status);
    }

    public Map<String, Object> changeView(ResidentChange c) {
        Resident r = residentRepository.findById(c.residentId).orElse(null);
        Household from = c.fromHouseholdId == null ? null : householdRepository.findById(c.fromHouseholdId).orElse(null);
        Household to = c.toHouseholdId == null ? null : householdRepository.findById(c.toHouseholdId).orElse(null);
        return Common.map(
                "id", c.id, "residentId", c.residentId, "residentName", r == null ? "" : r.fullName,
                "changeDate", c.changeDate, "changeType", c.changeType,
                "fromHouseholdId", c.fromHouseholdId, "fromHouseholdCode", from == null ? "" : from.householdCode,
                "toHouseholdId", c.toHouseholdId, "toHouseholdCode", to == null ? "" : to.householdCode,
                "note", c.note, "recordedBy", c.recordedBy, "createdAt", c.createdAt);
    }

    public Map<String, Object> registrationView(ResidenceRegistration g) {
        Resident r = residentRepository.findById(g.residentId).orElse(null);
        return Common.map(
                "id", g.id, "residentId", g.residentId, "residentName", r == null ? "" : r.fullName,
                "registrationType", g.registrationType, "startDate", g.startDate, "endDate", g.endDate,
                "otherAddress", g.otherAddress, "reason", g.reason,
                "recordedBy", g.recordedBy, "createdAt", g.createdAt);
    }

    public Map<String, Object> feeTypeView(FeeType f) {
        return Common.map(
                "id", f.id, "code", f.code, "name", f.name, "category", f.category,
                "calculationMethod", f.calculationMethod, "dataSource", f.dataSource,
                "meterType", f.meterType, "vehicleType", f.vehicleType,
                "unit", f.unit, "defaultUnitPrice", f.defaultUnitPrice,
                "isActive", f.isActive, "description", f.description, "createdAt", f.createdAt);
    }

    public Map<String, Object> periodView(BillingPeriod p) {
        List<Invoice> invoices = invoiceRepository.findByBillingPeriodId(p.id);
        BigDecimal total = invoices.stream().filter(i -> !"CANCELLED".equals(i.status))
                .map(i -> Common.nz(i.totalAmount)).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal paid = BigDecimal.ZERO;
        for (Invoice i : invoices) {
            if (!"CANCELLED".equals(i.status)) paid = paid.add(invoicePaid(i.id));
        }
        return Common.map(
                "id", p.id, "code", p.code, "name", p.name, "startDate", p.startDate,
                "endDate", p.endDate, "dueDate", p.dueDate, "status", p.status, "note", p.note,
                "invoiceCount", invoices.size(), "totalAmount", total, "paidAmount", paid,
                "createdAt", p.createdAt);
    }

    public Map<String, Object> meterView(Meter m) {
        Apartment a = apartmentRepository.findById(m.apartmentId).orElse(null);
        return Common.map(
                "id", m.id, "meterCode", m.meterCode, "apartmentId", m.apartmentId,
                "apartmentCode", a == null ? "" : a.apartmentCode, "meterType", m.meterType,
                "initialReading", m.initialReading, "installedDate", m.installedDate,
                "status", m.status, "note", m.note, "createdAt", m.createdAt);
    }

    public Map<String, Object> meterReadingView(MeterReading r) {
        Meter m = meterRepository.findById(r.meterId).orElse(null);
        Apartment a = m == null ? null : apartmentRepository.findById(m.apartmentId).orElse(null);
        BillingPeriod p = periodRepository.findById(r.billingPeriodId).orElse(null);
        return Common.map(
                "id", r.id, "meterId", r.meterId,
                "meterCode", m == null ? "" : m.meterCode,
                "meterType", m == null ? "" : m.meterType,
                "apartmentId", m == null ? null : m.apartmentId,
                "apartmentCode", a == null ? "" : a.apartmentCode,
                "billingPeriodId", r.billingPeriodId, "periodName", p == null ? "" : p.name,
                "startReading", r.startReading, "endReading", r.endReading,
                "consumption", r.consumption, "readingDate", r.readingDate,
                "status", r.status, "rejectionReason", r.rejectionReason, "note", r.note,
                "verifiedAt", r.verifiedAt);
    }

    public Map<String, Object> invoiceView(Invoice i) {
        Apartment a = apartmentRepository.findById(i.apartmentId).orElse(null);
        BillingPeriod p = periodRepository.findById(i.billingPeriodId).orElse(null);
        BigDecimal total = Common.nz(i.totalAmount);
        BigDecimal paid = invoicePaid(i.id);
        BigDecimal debt = total.subtract(paid).max(BigDecimal.ZERO);
        return Common.map(
                "id", i.id, "invoiceNumber", i.invoiceNumber, "code", i.invoiceNumber,
                "apartmentId", i.apartmentId, "apartmentCode", a == null ? "" : a.apartmentCode,
                "billingPeriodId", i.billingPeriodId, "periodId", i.billingPeriodId,
                "periodName", p == null ? "" : p.name,
                "dueDate", i.dueDate, "status", i.status,
                "totalAmount", total, "paidAmount", paid, "debt", debt,
                "overdueDays", debt.signum() > 0 ? Common.overdueDays(i.dueDate) : 0,
                "issuedAt", i.issuedAt, "cancelledAt", i.cancelledAt, "cancelReason", i.cancelReason,
                "note", i.note, "createdAt", i.createdAt);
    }

    public Map<String, Object> invoiceItemView(InvoiceItem it) {
        FeeType f = it.feeTypeId == null ? null : feeTypeRepository.findById(it.feeTypeId).orElse(null);
        return Common.map(
                "id", it.id, "invoiceId", it.invoiceId, "feeTypeId", it.feeTypeId,
                "feeTypeName", f == null ? "" : f.name,
                "description", it.description, "quantity", it.quantity, "unit", it.unit,
                "unitPrice", it.unitPrice, "amount", it.amount, "meterReadingId", it.meterReadingId);
    }

    public Map<String, Object> paymentView(Payment p) {
        List<PaymentAllocation> allocations = allocationRepository.findByIdPaymentId(p.id);
        List<Map<String, Object>> allocViews = allocations.stream().map(al -> {
            Invoice inv = invoiceRepository.findById(al.id.invoiceId).orElse(null);
            Apartment apartment = inv == null ? null : apartmentRepository.findById(inv.apartmentId).orElse(null);
            BillingPeriod period = inv == null ? null : periodRepository.findById(inv.billingPeriodId).orElse(null);
            List<Map<String, Object>> items = inv == null ? List.of()
                    : invoiceItemRepository.findByInvoiceId(inv.id).stream().map(it -> {
                        FeeType fee = it.feeTypeId == null ? null : feeTypeRepository.findById(it.feeTypeId).orElse(null);
                        return Common.map(
                                "feeTypeName", fee == null ? "" : fee.name,
                                "description", it.description,
                                "quantity", it.quantity,
                                "unit", it.unit,
                                "unitPrice", it.unitPrice,
                                "amount", it.amount);
                    }).toList();
            return Common.map(
                    "invoiceId", al.id.invoiceId,
                    "invoiceNumber", inv == null ? "" : inv.invoiceNumber,
                    "amount", al.amount,
                    "apartmentId", inv == null ? null : inv.apartmentId,
                    "apartmentCode", apartment == null ? "" : apartment.apartmentCode,
                    "periodName", period == null ? "" : period.name,
                    "invoiceTotal", inv == null ? BigDecimal.ZERO : Common.nz(inv.totalAmount),
                    "invoiceStatus", inv == null ? "" : inv.status,
                    "items", items);
        }).toList();
        return Common.map(
                "id", p.id, "paymentNumber", p.paymentNumber, "code", p.paymentNumber,
                "paymentMethod", p.paymentMethod, "method", p.paymentMethod,
                "amount", p.amount, "status", p.status, "transactionRef", p.transactionRef,
                "paidAt", p.paidAt, "confirmedAt", p.confirmedAt, "note", p.note,
                "allocations", allocViews, "createdAt", p.createdAt);
    }

    public Map<String, Object> vehicleView(Vehicle v) {
        VehicleRegistration reg = vehicleRegistrationRepository
                .findFirstByVehicleIdAndStatusIn(v.id, List.of("ACTIVE", "PENDING")).orElse(null);
        Apartment apartment = reg == null ? null : apartmentRepository.findById(reg.apartmentId).orElse(null);
        Resident resident = reg == null ? null : residentRepository.findById(reg.residentId).orElse(null);
        CardAssignment assignment = reg == null ? null
                : cardAssignmentRepository.findFirstByVehicleRegistrationIdAndEndedAtIsNull(reg.id).orElse(null);
        AccessCard card = assignment == null ? null : accessCardRepository.findById(assignment.cardId).orElse(null);
        return Common.map(
                "id", v.id, "licensePlate", v.licensePlate, "vehicleType", v.vehicleType,
                "brand", v.brand, "color", v.color, "createdAt", v.createdAt,
                "registrationId", reg == null ? null : reg.id,
                "registrationStatus", reg == null ? null : reg.status,
                "apartmentId", apartment == null ? null : apartment.id,
                "apartmentCode", apartment == null ? "" : apartment.apartmentCode,
                "residentId", resident == null ? null : resident.id,
                "residentName", resident == null ? "" : resident.fullName,
                "cardCode", card == null ? "" : card.cardCode,
                "cardUsageType", assignment == null ? "" : assignment.usageType);
    }

    public Map<String, Object> vehicleRegistrationView(VehicleRegistration r) {
        Vehicle v = vehicleRepository.findById(r.vehicleId).orElse(null);
        Resident resident = residentRepository.findById(r.residentId).orElse(null);
        Apartment a = apartmentRepository.findById(r.apartmentId).orElse(null);
        CardAssignment assignment = cardAssignmentRepository
                .findFirstByVehicleRegistrationIdAndEndedAtIsNull(r.id).orElse(null);
        AccessCard card = assignment == null ? null : accessCardRepository.findById(assignment.cardId).orElse(null);
        return Common.map(
                "id", r.id, "vehicleId", r.vehicleId,
                "licensePlate", v == null ? "" : v.licensePlate,
                "vehicleType", v == null ? "" : v.vehicleType,
                "brand", v == null ? "" : v.brand, "color", v == null ? "" : v.color,
                "residentId", r.residentId, "residentName", resident == null ? "" : resident.fullName,
                "apartmentId", r.apartmentId, "apartmentCode", a == null ? "" : a.apartmentCode,
                "startDate", r.startDate, "endDate", r.endDate, "status", r.status,
                "approvedAt", r.approvedAt, "note", r.note, "rejectionReason", r.rejectionReason,
                "createdAt", r.createdAt,
                "cardCode", card == null ? "" : card.cardCode);
    }

    public Map<String, Object> cardView(AccessCard c) {
        CardAssignment current = cardAssignmentRepository.findFirstByCardIdAndEndedAtIsNull(c.id).orElse(null);
        Resident r = current == null ? null : residentRepository.findById(current.residentId).orElse(null);
        Apartment a = current == null ? null : apartmentRepository.findById(current.apartmentId).orElse(null);
        VehicleRegistration vr = current == null || current.vehicleRegistrationId == null ? null
                : vehicleRegistrationRepository.findById(current.vehicleRegistrationId).orElse(null);
        Vehicle v = vr == null ? null : vehicleRepository.findById(vr.vehicleId).orElse(null);
        return Common.map(
                "id", c.id, "cardCode", c.cardCode, "status", c.status,
                "cardType", c.cardType == null ? "ELEVATOR" : c.cardType,
                "note", c.note,
                "currentResidentId", current == null ? null : current.residentId,
                "currentResidentName", r == null ? "" : r.fullName,
                "currentAssignmentId", current == null ? null : current.id,
                "currentFulfillmentStatus", current == null ? null : current.fulfillmentStatus,
                "currentUsageType", current == null ? null : current.usageType,
                "currentApartmentId", a == null ? null : a.id,
                "currentApartmentCode", a == null ? "" : a.apartmentCode,
                "currentLicensePlate", v == null ? "" : v.licensePlate,
                "createdAt", c.createdAt);
    }

    public Map<String, Object> cardAssignmentView(CardAssignment c) {
        AccessCard card = accessCardRepository.findById(c.cardId).orElse(null);
        Resident r = residentRepository.findById(c.residentId).orElse(null);
        Apartment a = apartmentRepository.findById(c.apartmentId).orElse(null);
        VehicleRegistration vr = c.vehicleRegistrationId == null ? null
                : vehicleRegistrationRepository.findById(c.vehicleRegistrationId).orElse(null);
        Vehicle v = vr == null ? null : vehicleRepository.findById(vr.vehicleId).orElse(null);
        return Common.map(
                "id", c.id, "cardId", c.cardId, "cardCode", card == null ? "" : card.cardCode,
                "residentId", c.residentId, "residentName", r == null ? "" : r.fullName,
                "apartmentId", c.apartmentId, "apartmentCode", a == null ? "" : a.apartmentCode,
                "usageType", c.usageType, "vehicleRegistrationId", c.vehicleRegistrationId,
                "licensePlate", v == null ? "" : v.licensePlate,
                "issuedAt", c.issuedAt, "endedAt", c.endedAt, "endReason", c.endReason,
                "fulfillmentStatus", c.fulfillmentStatus == null ? "ACTIVE" : c.fulfillmentStatus,
                "physicalConfirmedAt", c.physicalConfirmedAt, "deliveredAt", c.deliveredAt,
                "note", c.note);
    }

    public Map<String, Object> cardRequestView(CardRequest request) {
        Resident resident = residentRepository.findById(request.residentId).orElse(null);
        Apartment apartment = apartmentRepository.findById(request.apartmentId).orElse(null);
        VehicleRegistration registration = vehicleRegistrationRepository.findById(request.vehicleRegistrationId).orElse(null);
        Vehicle vehicle = registration == null ? null : vehicleRepository.findById(registration.vehicleId).orElse(null);
        CardAssignment assignment = request.assignmentId == null ? null
                : cardAssignmentRepository.findById(request.assignmentId).orElse(null);
        AccessCard card = assignment == null ? null : accessCardRepository.findById(assignment.cardId).orElse(null);
        return Common.map(
                "id", request.id,
                "residentId", request.residentId, "residentName", resident == null ? "" : resident.fullName,
                "apartmentId", request.apartmentId, "apartmentCode", apartment == null ? "" : apartment.apartmentCode,
                "usageType", request.usageType,
                "vehicleRegistrationId", request.vehicleRegistrationId,
                "licensePlate", vehicle == null ? "" : vehicle.licensePlate,
                "vehicleType", vehicle == null ? "" : vehicle.vehicleType,
                "status", request.status, "note", request.note,
                "rejectionReason", request.rejectionReason,
                "assignmentId", request.assignmentId,
                "cardCode", card == null ? "" : card.cardCode,
                "approvedBy", request.approvedBy, "approvedAt", request.approvedAt,
                "createdAt", request.createdAt);
    }

    public Map<String, Object> announcementView(Announcement a, boolean stats) {
        List<AnnouncementRecipient> recipients = recipientRepository.findByIdAnnouncementId(a.id);
        long readCount = recipients.stream().filter(r -> r.readAt != null).count();
        return Common.map(
                "id", a.id, "title", a.title, "content", a.content,
                "isImportant", a.isImportant, "status", a.status,
                "audience", a.audience, "targetValue", a.targetValue,
                "publishedAt", a.publishedAt, "createdBy", a.createdBy,
                "recipientCount", recipients.size(), "readCount", readCount,
                "createdAt", a.createdAt);
    }

    public Map<String, Object> maintenanceView(MaintenanceRequest r) {
        Apartment a = r.apartmentId == null ? null : apartmentRepository.findById(r.apartmentId).orElse(null);
        return Common.map(
                "id", r.id, "title", r.title, "description", r.description, "category", r.category,
                "apartmentId", r.apartmentId, "apartmentCode", a == null ? "" : a.apartmentCode,
                "locationText", r.locationText, "location", r.locationText,
                "status", r.status, "reportedBy", r.reportedBy, "handledBy", r.handledBy,
                "resolutionNote", r.resolutionNote, "createdAt", r.createdAt,
                "completedAt", r.completedAt);
    }

    public BigDecimal percent(long part, long total) {
        if (total == 0) return BigDecimal.ZERO;
        return BigDecimal.valueOf(part * 100.0 / total).setScale(1, RoundingMode.HALF_UP);
    }
}
