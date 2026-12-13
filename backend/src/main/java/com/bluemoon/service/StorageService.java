package com.bluemoon.service;

import com.bluemoon.web.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class StorageService {
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(".jpg", ".jpeg", ".png", ".webp", ".gif");
    private static final long MAX_SIZE = 5L * 1024 * 1024;
    private final Path root;

    public StorageService(@Value("${bluemoon.upload-dir:uploads}") String uploadDir) {
        this.root = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    public String storeRequestImage(Long requestId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("Vui lòng chọn tệp ảnh");
        }
        if (file.getSize() > MAX_SIZE) {
            throw ApiException.badRequest("Ảnh đính kèm không được vượt quá 5MB");
        }
        String original = file.getOriginalFilename() == null ? "image" : file.getOriginalFilename();
        String extension = "";
        int dot = original.lastIndexOf('.');
        if (dot >= 0) extension = original.substring(dot).toLowerCase(Locale.ROOT);
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw ApiException.badRequest("Chỉ hỗ trợ ảnh JPG, PNG, WEBP hoặc GIF");
        }
        try {
            Path directory = root.resolve("requests").resolve(String.valueOf(requestId));
            Files.createDirectories(directory);
            String storedName = UUID.randomUUID() + extension;
            Path target = directory.resolve(storedName);
            try (var stream = file.getInputStream()) {
                Files.copy(stream, target, StandardCopyOption.REPLACE_EXISTING);
            }
            return "/uploads/requests/" + requestId + "/" + storedName;
        } catch (IOException ex) {
            throw new ApiException(org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR,
                    "Không thể lưu ảnh đính kèm. Vui lòng thử lại.");
        }
    }
}
