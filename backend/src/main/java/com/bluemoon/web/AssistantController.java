package com.bluemoon.web;

import com.bluemoon.security.AuthUser;
import com.bluemoon.service.AssistantService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/assistant")
public class AssistantController {
    private final AssistantService assistantService;

    public AssistantController(AssistantService assistantService) {
        this.assistantService = assistantService;
    }

    public record ChatRequest(
            List<AssistantService.ChatMessage> messages,
            AssistantService.PageContext pageContext,
            List<AssistantService.PageContext> additionalContexts,
            String lang
    ) {
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        return Common.map(
                "configured", assistantService.isConfigured(),
                "model", assistantService.getModel()
        );
    }

    @PostMapping("/chat")
    public Map<String, Object> chat(
            @AuthenticationPrincipal AuthUser user,
            @RequestBody ChatRequest request) {
        AssistantService.ChatResult result = assistantService.chat(
                user,
                request != null ? request.messages() : List.of(),
                request != null ? request.pageContext() : null,
                request != null ? request.additionalContexts() : List.of(),
                request != null ? request.lang() : "vi"
        );
        return Common.map(
                "reply", result.reply(),
                "model", result.model(),
                "configured", result.configured()
        );
    }
}
