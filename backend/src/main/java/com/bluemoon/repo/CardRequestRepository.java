package com.bluemoon.repo;

import com.bluemoon.domain.CardRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CardRequestRepository extends JpaRepository<CardRequest, Long> {
    List<CardRequest> findAllByOrderByCreatedAtDesc();
    List<CardRequest> findByResidentIdOrderByCreatedAtDesc(Long residentId);
    List<CardRequest> findByStatusOrderByCreatedAtDesc(String status);
    Optional<CardRequest> findFirstByVehicleRegistrationIdAndStatusIn(Long vehicleRegistrationId, List<String> statuses);
}
