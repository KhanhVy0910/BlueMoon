package com.bluemoon.security;

public record AuthUser(Long id, String username, String fullName, String role, Long residentId) {
}
