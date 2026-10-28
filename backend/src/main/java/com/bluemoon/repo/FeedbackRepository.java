package com.bluemoon.repo;

import com.bluemoon.domain.Feedback;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FeedbackRepository extends JpaRepository<Feedback, Long> {
    List<Feedback> findAllByOrderByCreatedAtDesc();
    List<Feedback> findByResidentIdOrderByCreatedAtDesc(Long residentId);
}
