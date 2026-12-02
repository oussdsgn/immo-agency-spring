package com.immoagency.dto.resident;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Photo envoyée par le client (data URL JPEG, PNG ou WebP). */
public record PhotoUpload(@Size(max = 200) String name, @NotBlank @Size(max = 3000000) String dataUrl) {}
