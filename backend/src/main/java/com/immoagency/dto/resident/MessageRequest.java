package com.immoagency.dto.resident;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Message avec photos facultatives. */
public record MessageRequest(@Size(max = 1000) String body, @Size(max = 5) List<@Valid PhotoUpload> photos) {}
