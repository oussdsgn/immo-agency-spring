package com.immoagency.mapper;

import com.immoagency.dto.resident.PropertyDto;
import com.immoagency.dto.resident.ResidenceContactDto;
import com.immoagency.entity.Membership;
import com.immoagency.entity.Residence;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface PropertyMapper {

    @Mapping(target = "id", source = "unit.id")
    @Mapping(target = "residenceId", source = "unit.building.residence.id")
    @Mapping(target = "residenceName", source = "unit.building.residence.name")
    @Mapping(target = "buildingName", source = "unit.building.name")
    @Mapping(target = "floor", source = "unit.floor")
    @Mapping(target = "unit", source = "unit.number")
    @Mapping(target = "address", source = "unit.building.residence.address")
    @Mapping(target = "city", source = "unit.building.residence.city")
    @Mapping(target = "areaSqm", source = "unit.areaSqm")
    @Mapping(target = "rooms", source = "unit.rooms")
    @Mapping(target = "palette", source = "unit.building.residence.palette")
    @Mapping(target = "style", source = "unit.building.residence.style")
    @Mapping(target = "floors", source = "unit.building.residence.floors")
    @Mapping(target = "photo", source = "unit.building.residence.photo")
    @Mapping(target = "contact", source = "unit.building.residence")
    @Mapping(target = "amenities", source = "unit.building.residence.amenities")
    @Mapping(target = "agencyName", source = "unit.building.residence.agency.name")
    @Mapping(target = "agencyPhone", source = "unit.building.residence.agency.phone")
    PropertyDto toDto(Membership membership);

    @Mapping(target = "manager", source = "managerName")
    ResidenceContactDto toContact(Residence residence);
}
