package com.bluemoon.web;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.security.AuthUser;
import com.bluemoon.service.AuditService;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
public class MeterReadingImportController {
    private final BillingPeriodRepository periodRepository;
    private final BuildingRepository buildingRepository;
    private final FloorRepository floorRepository;
    private final ApartmentRepository apartmentRepository;
    private final MeterRepository meterRepository;
    private final MeterReadingRepository readingRepository;
    private final AuditService auditService;

    public MeterReadingImportController(BillingPeriodRepository periodRepository,
                                        BuildingRepository buildingRepository,
                                        FloorRepository floorRepository,
                                        ApartmentRepository apartmentRepository,
                                        MeterRepository meterRepository,
                                        MeterReadingRepository readingRepository,
                                        AuditService auditService) {
        this.periodRepository = periodRepository;
        this.buildingRepository = buildingRepository;
        this.floorRepository = floorRepository;
        this.apartmentRepository = apartmentRepository;
        this.meterRepository = meterRepository;
        this.readingRepository = readingRepository;
        this.auditService = auditService;
    }

    private static class RowData {
        int line;
        String apartmentCode;
        String meterCode;
        String meterType;
        BigDecimal startReading;
        BigDecimal endReading;
        BigDecimal consumption;
        LocalDate readingDate;
        String note;
        Meter meter;
        MeterReading existing;
        boolean verifiedConflict;
    }

    private static class Analysis {
        int total;
        List<RowData> rows = new ArrayList<>();
        List<String> errors = new ArrayList<>();
    }

    @PostMapping("/import/meter-readings/preview")
    public Map<String, Object> preview(@RequestParam Long billingPeriodId,
                                       @RequestParam("file") MultipartFile file) {
        BillingPeriod period = periodRepository.findById(billingPeriodId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy kỳ thanh toán"));
        ensurePeriodOpen(period);
        Analysis analysis = analyze(file, period);
        List<Map<String, Object>> previewRows = analysis.rows.stream().map(this::rowView).toList();
        List<Map<String, Object>> conflicts = analysis.rows.stream()
                .filter(row -> row.verifiedConflict).map(this::conflictView).toList();
        return Common.map(
                "periodId", period.id, "periodName", period.name,
                "total", analysis.total, "validCount", analysis.rows.size(),
                "errorCount", analysis.errors.size(), "errors", analysis.errors,
                "verifiedConflicts", conflicts, "preview", previewRows);
    }

    @PostMapping("/import/meter-readings")
    @Transactional
    public Map<String, Object> commit(@AuthenticationPrincipal AuthUser user,
                                      @RequestParam Long billingPeriodId,
                                      @RequestParam(defaultValue = "false") boolean overwriteVerified,
                                      @RequestParam("file") MultipartFile file) {
        BillingPeriod period = periodRepository.findById(billingPeriodId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy kỳ thanh toán"));
        ensurePeriodOpen(period);
        Analysis analysis = analyze(file, period);
        int created = 0;
        int updated = 0;
        int overwritten = 0;
        int skipped = 0;
        for (RowData row : analysis.rows) {
            boolean verified = row.existing != null && "VERIFIED".equals(row.existing.status);
            if (verified && !overwriteVerified) {
                skipped++;
                continue;
            }
            MeterReading reading = row.existing != null ? row.existing : new MeterReading();
            if (row.existing == null) {
                reading.meterId = row.meter.id;
                reading.billingPeriodId = period.id;
                created++;
            } else {
                updated++;
                if (verified) overwritten++;
            }
            reading.startReading = row.startReading;
            reading.endReading = row.endReading;
            reading.consumption = row.consumption;
            reading.readingDate = row.readingDate;
            reading.status = "PENDING";
            reading.recordedBy = user.id();
            reading.verifiedBy = null;
            reading.verifiedAt = null;
            reading.rejectionReason = null;
            reading.note = row.note;
            reading.updatedAt = LocalDateTime.now();
            readingRepository.save(reading);
        }
        auditService.log(user.id(), "Nhập Excel chỉ số điện nước", "METER_READING", period.id,
                "Kỳ " + period.name + ": " + created + " mới, " + updated + " cập nhật, "
                        + skipped + " bỏ qua, " + analysis.errors.size() + " lỗi");
        return Common.map("created", created, "updated", updated, "overwritten", overwritten,
                "skipped", skipped, "errors", analysis.errors, "total", analysis.total,
                "periodId", period.id, "periodName", period.name);
    }

    private Map<String, Object> rowView(RowData row) {
        return Common.map("line", row.line, "apartmentCode", row.apartmentCode,
                "meterCode", row.meterCode, "meterType", row.meterType,
                "startReading", row.startReading, "endReading", row.endReading,
                "consumption", row.consumption, "readingDate", row.readingDate,
                "verifiedConflict", row.verifiedConflict);
    }

    private Map<String, Object> conflictView(RowData row) {
        return Common.map("line", row.line, "apartmentCode", row.apartmentCode,
                "meterCode", row.meterCode, "meterType", row.meterType,
                "existingEndReading", row.existing == null ? null : row.existing.endReading,
                "newEndReading", row.endReading);
    }

    private Analysis analyze(MultipartFile file, BillingPeriod period) {
        Analysis analysis = new Analysis();
        Map<String, List<Map<String, String>>> sheets = readSheets(file);
        List<Map<String, String>> rows = sheets.get("ChiSo");
        if (rows == null) rows = sheets.values().stream().findFirst().orElse(List.of());
        int line = 1;
        for (Map<String, String> row : rows) {
            line++;
            if (row.values().stream().allMatch(value -> value == null || value.isBlank())) continue;
            analysis.total++;
            String buildingCode = trim(row.get("buildingCode"));
            String apartmentCode = trim(row.get("apartmentCode"));
            Integer floorNumber = parseInt(trim(row.get("floorNumber")));
            String meterTypeRaw = trim(row.get("meterType"));
            String meterType = normalizeMeterType(meterTypeRaw);
            BigDecimal endReading = parseDecimal(trim(row.get("endReading")));
            if (buildingCode.isBlank() || apartmentCode.isBlank() || floorNumber == null) {
                analysis.errors.add("Dòng " + line + ": cần có buildingCode, floorNumber và apartmentCode");
                continue;
            }
            if (meterType == null) {
                analysis.errors.add("Dòng " + line + ": loại công tơ không hợp lệ (" + meterTypeRaw + ")");
                continue;
            }
            if (endReading == null || endReading.signum() < 0) {
                analysis.errors.add("Dòng " + line + ": chỉ số cuối không hợp lệ");
                continue;
            }
            Building building = buildingRepository.findByCode(buildingCode).orElse(null);
            if (building == null) {
                analysis.errors.add("Dòng " + line + ": tòa nhà " + buildingCode + " chưa có trong mặt bằng");
                continue;
            }
            Apartment apartment = apartmentRepository.findByApartmentCode(apartmentCode).orElse(null);
            if (apartment == null) {
                analysis.errors.add("Dòng " + line + ": căn hộ " + apartmentCode + " chưa có trong mặt bằng");
                continue;
            }
            Floor floor = floorRepository.findById(apartment.floorId).orElse(null);
            if (floor == null || !building.id.equals(floor.buildingId)) {
                analysis.errors.add("Dòng " + line + ": căn hộ " + apartmentCode + " không thuộc tòa " + buildingCode);
                continue;
            }
            if (!floorNumber.equals(floor.floorNumber)) {
                analysis.errors.add("Dòng " + line + ": căn hộ " + apartmentCode + " không thuộc tầng " + floorNumber);
                continue;
            }
            Meter meter = meterRepository.findFirstByApartmentIdAndMeterTypeAndStatus(apartment.id, meterType, "ACTIVE")
                    .orElse(null);
            if (meter == null) {
                analysis.errors.add("Dòng " + line + ": căn hộ " + apartmentCode + " chưa có công tơ "
                        + ("ELECTRICITY".equals(meterType) ? "điện" : "nước") + " đang hoạt động");
                continue;
            }
            MeterReading existing = readingRepository.findByMeterIdAndBillingPeriodId(meter.id, period.id).orElse(null);
            List<MeterReading> others = readingRepository.findByMeterIdOrderByReadingDateDesc(meter.id).stream()
                    .filter(item -> !Objects.equals(item.billingPeriodId, period.id)).toList();
            MeterReading previous = others.stream().filter(item -> "VERIFIED".equals(item.status)).findFirst()
                    .orElse(others.isEmpty() ? null : others.get(0));
            BigDecimal startReading;
            if (previous != null && previous.endReading != null) {
                startReading = previous.endReading;
            } else if (existing != null && existing.startReading != null) {
                startReading = existing.startReading;
            } else {
                startReading = Common.nz(meter.initialReading);
            }
            if (endReading.compareTo(startReading) < 0) {
                analysis.errors.add("Dòng " + line + ": chỉ số cuối " + endReading + " nhỏ hơn chỉ số đầu " + startReading);
                continue;
            }
            LocalDate readingDate = parseDate(trim(row.get("readingDate")));
            if (readingDate == null) readingDate = period.endDate != null ? period.endDate : LocalDate.now();
            RowData data = new RowData();
            data.line = line;
            data.apartmentCode = apartmentCode;
            data.meterCode = meter.meterCode;
            data.meterType = meterType;
            data.startReading = startReading.setScale(2, RoundingMode.HALF_UP);
            data.endReading = endReading.setScale(2, RoundingMode.HALF_UP);
            data.consumption = endReading.subtract(startReading).setScale(2, RoundingMode.HALF_UP);
            data.readingDate = readingDate;
            data.note = blankToNull(trim(row.get("note")));
            data.meter = meter;
            data.existing = existing;
            data.verifiedConflict = existing != null && "VERIFIED".equals(existing.status);
            analysis.rows.add(data);
        }
        return analysis;
    }

    private void ensurePeriodOpen(BillingPeriod period) {
        if ("CLOSED".equals(period.status)) {
            throw ApiException.badRequest("Kỳ " + period.name + " đã đóng. Mở lại kỳ trước khi nhập chỉ số.");
        }
    }

    private String normalizeMeterType(String value) {
        String v = value == null ? "" : value.trim().toLowerCase();
        if (v.equals("electricity") || v.equals("dien") || v.equals("điện")) return "ELECTRICITY";
        if (v.equals("water") || v.equals("nuoc") || v.equals("nước")) return "WATER";
        return null;
    }

    private Map<String, List<Map<String, String>>> readSheets(MultipartFile file) {
        Map<String, List<Map<String, String>>> sheets = new LinkedHashMap<>();
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("Vui lòng chọn file dữ liệu");
        }
        String filename = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase();
        try {
            if (filename.endsWith(".csv")) {
                sheets.put("", parseCsv(new String(file.getBytes(), StandardCharsets.UTF_8)));
                return sheets;
            }
            try (InputStream in = file.getInputStream(); Workbook workbook = WorkbookFactory.create(in)) {
                DataFormatter formatter = new DataFormatter();
                for (int s = 0; s < workbook.getNumberOfSheets(); s++) {
                    Sheet sheet = workbook.getSheetAt(s);
                    List<Map<String, String>> rows = new ArrayList<>();
                    Row header = sheet.getRow(sheet.getFirstRowNum());
                    if (header != null) {
                        List<String> names = new ArrayList<>();
                        List<Integer> indexes = new ArrayList<>();
                        for (Cell cell : header) {
                            String name = cellValue(cell, formatter).trim();
                            if (!name.isBlank()) {
                                names.add(name);
                                indexes.add(cell.getColumnIndex());
                            }
                        }
                        for (int r = sheet.getFirstRowNum() + 1; r <= sheet.getLastRowNum(); r++) {
                            Row row = sheet.getRow(r);
                            if (row == null) continue;
                            Map<String, String> data = new LinkedHashMap<>();
                            boolean hasValue = false;
                            for (int i = 0; i < names.size(); i++) {
                                String value = cellValue(row.getCell(indexes.get(i)), formatter).trim();
                                data.put(names.get(i), value);
                                if (!value.isBlank()) hasValue = true;
                            }
                            if (hasValue) rows.add(data);
                        }
                    }
                    sheets.put(workbook.getSheetName(s), rows);
                }
            }
            return sheets;
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            throw ApiException.badRequest("Không đọc được file Excel/CSV: " + e.getMessage());
        }
    }

    private String cellValue(Cell cell, DataFormatter formatter) {
        if (cell == null) return "";
        try {
            if (DateUtil.isCellDateFormatted(cell)) {
                return cell.getLocalDateTimeCellValue().toLocalDate().toString();
            }
        } catch (Exception ignored) {
            // fall through
        }
        return formatter.formatCellValue(cell);
    }

    private List<Map<String, String>> parseCsv(String content) {
        List<Map<String, String>> rows = new ArrayList<>();
        if (content.startsWith("\uFEFF")) content = content.substring(1);
        String[] lines = content.replace("\r\n", "\n").replace('\r', '\n').split("\n");
        if (lines.length < 2) return rows;
        List<String> headers = splitCsv(lines[0]);
        for (int line = 1; line < lines.length; line++) {
            if (lines[line].isBlank()) continue;
            List<String> cells = splitCsv(lines[line]);
            Map<String, String> row = new LinkedHashMap<>();
            for (int i = 0; i < headers.size(); i++) {
                String name = headers.get(i).trim();
                if (name.isBlank()) continue;
                row.put(name, i < cells.size() ? cells.get(i).trim() : "");
            }
            rows.add(row);
        }
        return rows;
    }

    private List<String> splitCsv(String line) {
        List<String> cells = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean inQuotes = false;
        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (c == '"') {
                if (inQuotes && i + 1 < line.length() && line.charAt(i + 1) == '"') {
                    current.append('"');
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (c == ',' && !inQuotes) {
                cells.add(current.toString());
                current.setLength(0);
            } else {
                current.append(c);
            }
        }
        cells.add(current.toString());
        return cells;
    }

    private LocalDate parseDate(String value) {
        if (value == null || value.isBlank()) return null;
        String v = value.trim();
        List<DateTimeFormatter> formats = List.of(
                DateTimeFormatter.ISO_LOCAL_DATE,
                DateTimeFormatter.ofPattern("dd/MM/yyyy"),
                DateTimeFormatter.ofPattern("d/M/yyyy"),
                DateTimeFormatter.ofPattern("dd-MM-yyyy"),
                DateTimeFormatter.ofPattern("yyyy/MM/dd"));
        for (DateTimeFormatter formatter : formats) {
            try {
                return LocalDate.parse(v, formatter);
            } catch (Exception ignored) {
                // try next
            }
        }
        return null;
    }

    private String trim(String value) {
        return value == null ? "" : value.trim();
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private Integer parseInt(String value) {
        try {
            return Integer.parseInt(value.trim());
        } catch (Exception e) {
            return null;
        }
    }

    private BigDecimal parseDecimal(String value) {
        try {
            return new BigDecimal(value.trim());
        } catch (Exception e) {
            return null;
        }
    }
}
