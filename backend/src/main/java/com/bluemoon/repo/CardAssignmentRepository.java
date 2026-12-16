package com.bluemoon.repo;

import com.bluemoon.domain.CardAssignment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CardAssignmentRepository extends JpaRepository<CardAssignment, Long> {
    List<CardAssignment> findAllByOrderByIssuedAtDesc();
    List<CardAssignment> findByResidentId(Long residentId);
    List<CardAssignment> findByApartmentId(Long apartmentId);
    Optional<CardAssignment> findFirstByCardIdAndEndedAtIsNull(Long cardId);
    Optional<CardAssignment> findFirstByVehicleRegistrationIdAndEndedAtIsNull(Long vehicleRegistrationId);
}
