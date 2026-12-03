package com.immoagency.mapper;

import com.immoagency.dto.agency.BuildingDto;
import com.immoagency.dto.agency.MemberDto;
import com.immoagency.dto.agency.ResidenceDetailDto;
import com.immoagency.dto.agency.TechnicianDto;
import com.immoagency.dto.agency.UnitDto;
import com.immoagency.entity.Building;
import com.immoagency.entity.Membership;
import com.immoagency.entity.Residence;
import com.immoagency.entity.Technician;
import com.immoagency.entity.Unit;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.TreeSet;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface RealEstateMapper {

    @Mapping(target = "agencyId", source = "agency.id")
    @Mapping(target = "agencyName", source = "agency.name")
    TechnicianDto toDto(Technician technician);

    @Mapping(target = "userId", source = "user.id")
    @Mapping(target = "fullName", source = "user.fullName")
    @Mapping(target = "email", source = "user.email")
    @Mapping(target = "phone", source = "user.phone")
    MemberDto toMember(Membership membership);

    List<MemberDto> toMembers(List<Membership> memberships);

    /** Résidence → bâtiments triés → logements triés par étage puis numéro, chacun avec ses occupants. */
    default ResidenceDetailDto toDetail(Residence r, List<Building> buildings, List<Unit> units, Map<UUID, List<Membership>> membersByUnit) {
        Comparator<Unit> order = Comparator.comparing((Unit u) -> u.getFloor() == null ? 0 : u.getFloor())
                .thenComparing(u -> String.format("%10s", u.getNumber()));
        List<BuildingDto> b = buildings.stream()
                .map(building -> new BuildingDto(building.getId(), building.getName(), units.stream()
                        .filter(u -> u.getBuilding().getId().equals(building.getId()))
                        .sorted(order)
                        .map(u -> new UnitDto(u.getId(), u.getFloor(), u.getNumber(), u.getAreaSqm(), u.getRooms(), u.getAccessCode(),
                                toMembers(membersByUnit.getOrDefault(u.getId(), List.of()))))
                        .toList()))
                .toList();
        return new ResidenceDetailDto(r.getId(), r.getName(), r.getAddress(), r.getCity(), r.getManagerName(), r.getPhone(), r.getEmail(),
                r.getEmergencyPhone(), r.getGuardPhone(), new TreeSet<>(r.getAmenities()), r.getPalette(), r.getStyle(), r.getFloors(), r.getPhoto(), r.getAgency().getId(), r.getAgency().getName(), b);
    }
}
