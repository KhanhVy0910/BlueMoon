package com.bluemoon.web;

import com.bluemoon.repo.ApartmentRepository;
import com.bluemoon.repo.BuildingRepository;
import com.bluemoon.repo.FloorRepository;
import com.bluemoon.repo.ResidentRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/public")
public class PublicController {
    private final BuildingRepository buildingRepository;
    private final FloorRepository floorRepository;
    private final ApartmentRepository apartmentRepository;
    private final ResidentRepository residentRepository;

    public PublicController(BuildingRepository buildingRepository, FloorRepository floorRepository,
                            ApartmentRepository apartmentRepository, ResidentRepository residentRepository) {
        this.buildingRepository = buildingRepository;
        this.floorRepository = floorRepository;
        this.apartmentRepository = apartmentRepository;
        this.residentRepository = residentRepository;
    }

    @GetMapping("/overview")
    public Map<String, Object> overview() {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("buildingCount", buildingRepository.count());
        data.put("floorCount", floorRepository.count());
        data.put("apartmentCount", apartmentRepository.count());
        data.put("occupiedApartmentCount", apartmentRepository.countByStatus("OCCUPIED"));
        data.put("vacantApartmentCount", apartmentRepository.countByStatus("VACANT"));
        data.put("maintenanceApartmentCount", apartmentRepository.countByStatus("MAINTENANCE"));
        data.put("residentCount", residentRepository.count());
        return data;
    }
}
