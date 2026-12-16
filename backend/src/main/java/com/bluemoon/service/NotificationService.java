package com.bluemoon.service;

import com.bluemoon.domain.Resident;
import com.bluemoon.domain.UserNotification;
import com.bluemoon.repo.ResidentRepository;
import com.bluemoon.repo.UserNotificationRepository;
import org.springframework.stereotype.Service;

@Service
public class NotificationService {
    private final UserNotificationRepository notificationRepository;
    private final ResidentRepository residentRepository;

    public NotificationService(UserNotificationRepository notificationRepository,
                               ResidentRepository residentRepository) {
        this.notificationRepository = notificationRepository;
        this.residentRepository = residentRepository;
    }

    public void notifyUser(Long userId, String title, String content, String type, String link) {
        if (userId == null) return;
        UserNotification notification = new UserNotification();
        notification.userId = userId;
        notification.title = title;
        notification.content = content;
        notification.type = type;
        notification.link = link;
        notificationRepository.save(notification);
    }

    public void notifyResident(Long residentId, String title, String content, String type, String link) {
        if (residentId == null) return;
        Resident resident = residentRepository.findById(residentId).orElse(null);
        if (resident != null && resident.userId != null) {
            notifyUser(resident.userId, title, content, type, link);
        }
    }
}
