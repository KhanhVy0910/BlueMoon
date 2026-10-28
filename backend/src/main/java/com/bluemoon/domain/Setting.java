package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "settings")
public class Setting extends BaseEntity {
    @Column(name = "setting_key", nullable = false, unique = true)
    public String settingKey;
    @Column(name = "setting_value")
    public String settingValue;
    public String description;
}
