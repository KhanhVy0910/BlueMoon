package com.bluemoon.service;

import com.bluemoon.security.AuthUser;
import com.bluemoon.web.ApiException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AssistantService {
    private static final Logger log = LoggerFactory.getLogger(AssistantService.class);
    private static final int MAX_HISTORY_MESSAGES = 12;

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String apiKey;
    private final String baseUrl;
    private final String model;
    private final int timeoutSeconds;

    public AssistantService(
            ObjectMapper objectMapper,
            @Value("${bluemoon.openai.api-key:}") String apiKey,
            @Value("${bluemoon.openai.base-url:https://api.openai.com/v1}") String baseUrl,
            @Value("${bluemoon.openai.model:gpt-4o-mini}") String model,
            @Value("${bluemoon.openai.timeout-seconds:45}") int timeoutSeconds) {
        this.objectMapper = objectMapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.baseUrl = (baseUrl == null || baseUrl.isBlank() ? "https://api.openai.com/v1" : baseUrl.trim())
                .replaceAll("/+$", "");
        this.model = model == null || model.isBlank() ? "gpt-4o-mini" : model.trim();
        this.timeoutSeconds = Math.max(10, timeoutSeconds);
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .build();
    }

    public boolean isConfigured() {
        return !apiKey.isBlank();
    }

    public String getModel() {
        return model;
    }

    public record ChatMessage(String role, String content) {
    }

    public record PageContext(
            String pathname,
            String pageTitle,
            String subtitle,
            String activeTab,
            List<String> visibleButtons,
            List<String> visibleKpis,
            String openModalTitle,
            List<String> tourGuideNotes
    ) {
    }

    public record ChatResult(String reply, String model, boolean configured) {
    }

    public ChatResult chat(AuthUser user, List<ChatMessage> history, PageContext pageContext, List<PageContext> additionalContexts, String lang) {
        boolean isEn = "en".equalsIgnoreCase(lang);
        List<ChatMessage> safeHistory = history == null ? List.of() : history.stream()
                .filter(m -> m != null && m.content() != null && !m.content().isBlank())
                .filter(m -> "user".equals(m.role()) || "assistant".equals(m.role()))
                .toList();

        if (safeHistory.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, isEn ? "Please enter a question." : "Vui lòng nhập nội dung câu hỏi.");
        }

        List<PageContext> safeExtra = additionalContexts == null ? List.of() : additionalContexts.stream()
                .filter(c -> c != null && c.pathname() != null && !c.pathname().isBlank())
                .limit(6)
                .toList();

        if (!isConfigured()) {
            return new ChatResult(buildFallbackReply(user, safeHistory.get(safeHistory.size() - 1).content(), pageContext, safeExtra), model, false);
        }

        List<ChatMessage> trimmedHistory = safeHistory.size() > MAX_HISTORY_MESSAGES
                ? safeHistory.subList(safeHistory.size() - MAX_HISTORY_MESSAGES, safeHistory.size())
                : safeHistory;

        List<Map<String, String>> openAiMessages = new ArrayList<>();
        openAiMessages.add(Map.of("role", "system", "content", buildSystemPrompt(user, pageContext, safeExtra, isEn)));
        for (ChatMessage msg : trimmedHistory) {
            openAiMessages.add(Map.of(
                    "role", msg.role(),
                    "content", truncate(msg.content(), 4000)
            ));
        }

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", model);
        payload.put("temperature", 0.4);
        payload.put("max_tokens", 900);
        payload.put("messages", openAiMessages);

        try {
            String requestBody = objectMapper.writeValueAsString(payload);
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(baseUrl + "/chat/completions"))
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(requestBody, StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.warn("OpenAI API returned status {}: {}", response.statusCode(), truncate(response.body(), 500));
                String detail = extractOpenAiError(response.body());
                throw new ApiException(HttpStatus.BAD_GATEWAY,
                        detail != null ? "OpenAI API lỗi: " + detail : "Không thể kết nối tới OpenAI API (HTTP " + response.statusCode() + ").");
            }

            JsonNode root = objectMapper.readTree(response.body());
            JsonNode contentNode = root.path("choices").path(0).path("message").path("content");
            String reply = contentNode.isMissingNode() || contentNode.isNull() ? "" : contentNode.asText("").trim();
            if (reply.isBlank()) {
                reply = "Xin lỗi, mình chưa nhận được phản hồi từ mô hình AI. Bạn thử hỏi lại nhé.";
            }
            return new ChatResult(reply, model, true);
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Failed to call OpenAI API", ex);
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Không thể gọi OpenAI API lúc này: " + ex.getMessage());
        }
    }

    private String extractOpenAiError(String body) {
        try {
            JsonNode node = objectMapper.readTree(body);
            String msg = node.path("error").path("message").asText("");
            return msg.isBlank() ? null : msg;
        } catch (Exception ignored) {
            return null;
        }
    }

    private String buildSystemPrompt(AuthUser user, PageContext ctx, List<PageContext> extraContexts, boolean isEn) {
        StringBuilder sb = new StringBuilder();
        sb.append(isEn ? """
                You are Blue Moon AI — the official virtual assistant for the Blue Moon Apartment Management System.
                Help users understand features, buttons, workflows, and the live data currently displayed on screen.

                RESPONSE RULES:
                - Always respond in clear, friendly, concise English using bullet points where helpful.
                - Only guide features available to the user's current role. Never invent non-existent buttons or pages.
                - When directing users to another page/tab, include an internal Markdown link with the exact route, e.g. [Invoices](/admin/finance/invoices) or [Requests](/resident/maintenance).
                - If the user attached multiple tabs via @mention or is viewing a tab, synthesize information across all tracked tabs accurately.

                USER INFO:
                """ : """
                Bạn là Blue Moon AI — trợ lý ảo chính thức của hệ thống quản lý chung cư Blue Moon.
                Nhiệm vụ của bạn là hướng dẫn người dùng sử dụng trang web, giải thích chức năng, từng nút bấm, quy trình nghiệp vụ và thông tin đang hiển thị trên màn hình.

                QUY TẮC TRẢ LỜI:
                - Luôn trả lời bằng tiếng Việt tự nhiên, thân thiện, ngắn gọn, đi thẳng vào trọng tâm và chia gạch đầu dòng dễ đọc.
                - Chỉ hướng dẫn các chức năng phù hợp với vai trò của người dùng hiện tại. Không bịa ra nút bấm hay tính năng không có trong hệ thống.
                - Khi hướng dẫn người dùng sang một trang/tab khác trong ứng dụng, hãy chèn liên kết Markdown nội bộ đúng đường dẫn, ví dụ: [Hóa đơn](/admin/finance/invoices) hoặc [Phản ánh](/resident/maintenance).
                - Nếu người dùng đính kèm nhiều tab (qua @mention) hoặc đang mở tab hiện tại, hãy đối chiếu và tổng hợp thông tin giữa tất cả các tab đó để trả lời chính xác.

                THÔNG TIN NGƯỜI DÙNG:
                """);
        sb.append("- Họ tên: ").append(user.fullName() != null ? user.fullName() : user.username()).append("\n");
        sb.append("- Vai trò: ").append(describeRole(user.role())).append("\n\n");

        sb.append(knowledgeBaseForRole(user.role())).append("\n");

        if (ctx != null && ctx.pathname() != null && !ctx.pathname().isBlank()) {
            sb.append("NGỮ CẢNH TAB HIỆN TẠI NGƯỜI DÙNG ĐANG MỞ:\n");
            appendPageContext(sb, ctx);
            sb.append("\n");
        }

        if (extraContexts != null && !extraContexts.isEmpty()) {
            sb.append("CÁC TAB KHÁC NGƯỜI DÙNG ĐÍNH KÈM QUA @MENTION (THEO DÕI CÙNG LÚC):\n");
            int idx = 1;
            for (PageContext extra : extraContexts) {
                sb.append("[Tab đính kèm ").append(idx++).append("]\n");
                appendPageContext(sb, extra);
            }
        }
        return sb.toString();
    }

    private void appendPageContext(StringBuilder sb, PageContext ctx) {
        sb.append("- Đường dẫn: ").append(ctx.pathname()).append("\n");
        if (ctx.pageTitle() != null && !ctx.pageTitle().isBlank()) {
            sb.append("- Tên trang: ").append(ctx.pageTitle()).append("\n");
        }
        if (ctx.subtitle() != null && !ctx.subtitle().isBlank()) {
            sb.append("- Mô tả trang: ").append(ctx.subtitle()).append("\n");
        }
        if (ctx.activeTab() != null && !ctx.activeTab().isBlank()) {
            sb.append("- Tab con / bộ lọc đang chọn: ").append(ctx.activeTab()).append("\n");
        }
        if (ctx.openModalTitle() != null && !ctx.openModalTitle().isBlank()) {
            sb.append("- Cửa sổ/Ngăn chi tiết đang mở: ").append(ctx.openModalTitle()).append("\n");
        }
        if (ctx.visibleButtons() != null && !ctx.visibleButtons().isEmpty()) {
            sb.append("- Các nút bấm đang hiển thị trên trang: ")
                    .append(String.join(", ", ctx.visibleButtons().stream().limit(20).toList()))
                    .append("\n");
        }
        if (ctx.visibleKpis() != null && !ctx.visibleKpis().isEmpty()) {
            sb.append("- Các thẻ KPI đang hiển thị:\n");
            for (String kpi : ctx.visibleKpis().stream().limit(8).toList()) {
                sb.append("  * ").append(truncate(kpi, 160)).append("\n");
            }
        }
        if (ctx.tourGuideNotes() != null && !ctx.tourGuideNotes().isEmpty()) {
            sb.append("- Hướng dẫn chi tiết các thành phần trên tab này:\n");
            for (String note : ctx.tourGuideNotes().stream().limit(10).toList()) {
                sb.append("  * ").append(truncate(note, 220)).append("\n");
            }
        }
    }

    private String describeRole(String role) {
        if ("ADMIN".equals(role)) return "Quản trị viên / Ban quản lý (ADMIN — toàn quyền mặt bằng, cư dân, tài chính, vận hành, hệ thống)";
        if ("ACCOUNTANT".equals(role)) return "Kế toán (ACCOUNTANT — tài chính, hóa đơn, thanh toán, công nợ, đối soát, điện nước, thẻ, thông báo, báo cáo)";
        return "Cư dân (RESIDENT — cổng cư dân xem căn hộ, hóa đơn, thanh toán, gửi phản ánh, đăng ký xe, xin cấp thẻ, thông báo)";
    }

    private String knowledgeBaseForRole(String role) {
        if ("RESIDENT".equals(role)) {
            return """
                    CÁC PHÂN HỆ CỔNG CƯ DÂN BLUE MOON:
                    - [Trang chủ](/resident/home): Tổng quan căn hộ, công nợ, hóa đơn chưa thanh toán, thông báo mới.
                    - [Căn hộ của tôi](/resident/apartments): Thông tin chi tiết căn hộ, diện tích, tình trạng cư trú và thành viên hộ.
                    - [Hóa đơn](/resident/invoices): Danh sách hóa đơn theo kỳ, lọc theo căn hộ, bấm "Chi tiết" để xem từng khoản phí.
                    - [Thanh toán](/resident/payments): Lịch sử giao dịch đã thanh toán và trạng thái xác nhận từ Ban quản lý.
                    - [Phản ánh](/resident/maintenance): Bấm "Gửi yêu cầu" để báo sự cố bảo trì/sửa chữa và theo dõi tiến độ xử lý.
                    - [Thông báo](/resident/announcements): Xem thông báo chung & cá nhân, bấm "Đánh dấu đã đọc" hoặc "Đánh dấu tất cả đã đọc".
                    - [Phương tiện](/resident/vehicles): Bấm "Đăng ký xe" để gửi yêu cầu đăng ký biển số xe mới cho căn hộ.
                    - [Thẻ của tôi](/resident/cards): Bấm "Yêu cầu thẻ gửi xe" cho phương tiện đã duyệt và theo dõi tiến độ giao thẻ.
                    - [Hồ sơ](/resident/profile): Cập nhật thông tin cá nhân ("Lưu thông tin") và "Đổi mật khẩu".
                    - Nút dấu hỏi (?) ở góc phải dưới: xem lại hướng dẫn từng trang hoặc đặt lại hướng dẫn các tab.
                    """;
        }
        return """
                CÁC PHÂN HỆ QUẢN TRỊ & KẾ TOÁN BLUE MOON:
                - [Tổng quan](/admin/dashboard): Thẻ KPI căn hộ, cư dân, công nợ, chờ xử lý, hóa đơn quá hạn, chỉ số chờ duyệt và bảng hóa đơn gần đây.
                - [Quản lý mặt bằng](/admin/buildings) (ADMIN): Quản lý Tòa nhà -> Tầng -> Căn hộ, hỗ trợ "Thêm tòa nhà", "Nhập Excel", "Làm mới".
                - [Hộ & Cư dân](/admin/residents) & [Hồ sơ cư trú](/admin/resident-records) (ADMIN): Tạo hộ, nhập Excel cư dân, quản lý thành viên và quan hệ cư trú.
                - Tài chính (ADMIN & ACCOUNTANT):
                  * [Tổng quan tài chính](/admin/finance): KPI doanh thu/công nợ, nút "Tạo hóa đơn", "Ghi nhận thanh toán".
                  * [Danh mục phí](/admin/finance/fee-types): Khai báo các loại phí dịch vụ, bật/tắt áp dụng.
                  * [Kỳ thanh toán](/admin/finance/billing-periods): Tạo kỳ thu phí theo tháng/năm.
                  * [Công tơ](/admin/meters) & [Chỉ số điện nước](/admin/meter-readings): Ghi chỉ số, "Nhập Excel chỉ số", "Duyệt" / "Từ chối" chỉ số.
                  * [Hóa đơn](/admin/finance/invoices): Chọn kỳ -> bấm "Tạo hóa đơn" (tạo bản Nháp) -> kiểm tra -> tích chọn và bấm "Phát hành đã chọn" (hoặc bấm "Phát hành" lẻ từng dòng).
                  * [Thanh toán](/admin/finance/payments): "Ghi nhận thanh toán", phân bổ cho 1 hoặc nhiều hóa đơn, bấm "Xác nhận" / "Thất bại".
                  * [Công nợ](/admin/finance/debts): Xem công nợ từng căn hộ, bấm "Thu nợ" nhanh hoặc "Xuất CSV".
                  * [Đối soát](/admin/finance/reconciliation): Bấm "Chạy lại" kiểm tra sai lệch hóa đơn/thanh toán/công nợ, "Xuất CSV".
                - Vận hành (ADMIN; riêng Thẻ có cả ACCOUNTANT):
                  * [Tổng quan vận hành](/admin/operations), [Phương tiện](/admin/vehicles), [Thẻ](/admin/access-cards), [Bảo trì](/admin/maintenance).
                - [Thông báo](/admin/announcements): Soạn thông báo và bấm "Phát hành" gửi tới cư dân.
                - [Báo cáo](/admin/reports): Xem báo cáo tổng hợp theo kỳ và "Xuất CSV".
                - Hệ thống (ADMIN): [Tài khoản](/admin/users) (duyệt, sửa, khóa/mở khóa), [Nhật ký](/admin/audit-logs).
                - Nút dấu hỏi (?) ở góc phải dưới: xem lại hướng dẫn tổng quan, hướng dẫn trang hiện tại hoặc đặt lại hướng dẫn các tab.
                """;
    }

    private String buildFallbackReply(AuthUser user, String question, PageContext ctx, List<PageContext> extraContexts) {
        StringBuilder sb = new StringBuilder();
        sb.append("**Trợ lý AI đang ở chế độ ngoại tuyến** (chưa cấu hình `OPENAI_API_KEY` ở backend).\n\n");
        List<PageContext> all = new ArrayList<>();
        if (ctx != null && ctx.pageTitle() != null && !ctx.pageTitle().isBlank()) all.add(ctx);
        if (extraContexts != null) all.addAll(extraContexts);
        if (!all.isEmpty()) {
            sb.append("Các tab AI đang theo dõi cùng lúc:\n");
            for (PageContext item : all) {
                sb.append("- **").append(item.pageTitle()).append("** (`").append(item.pathname()).append("`)\n");
                if (item.tourGuideNotes() != null && !item.tourGuideNotes().isEmpty()) {
                    for (String note : item.tourGuideNotes().stream().limit(3).toList()) {
                        sb.append("  - ").append(note).append("\n");
                    }
                }
            }
        }
        sb.append("\nĐể kích hoạt trả lời thông minh bằng GPT (`").append(model).append("`), hãy thiết lập biến môi trường `OPENAI_API_KEY` cho backend rồi khởi động lại server.");
        return sb.toString();
    }

    private String truncate(String text, int max) {
        if (text == null) return "";
        return text.length() <= max ? text : text.substring(0, max) + "...";
    }
}
