package com.tektra.Backend.repositories;

import com.tektra.Backend.domain.equipamento.kit.KitItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface KitItemRepository extends JpaRepository<KitItem, Long> {
	List<KitItem> findByKitIdOrderByIdAsc(Long kitId);
	void deleteByKitId(Long kitId);
}

