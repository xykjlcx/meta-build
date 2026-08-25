package com.metabuild.business.warehouse.domain.warehouse;

import com.metabuild.business.warehouse.api.WarehouseErrorCodes;
import com.metabuild.business.warehouse.api.cmd.WarehouseCreateCmd;
import com.metabuild.business.warehouse.api.cmd.WarehouseUpdateCmd;
import com.metabuild.business.warehouse.api.qry.WarehouseQry;
import com.metabuild.business.warehouse.api.vo.WarehouseDetailVo;
import com.metabuild.business.warehouse.api.vo.WarehouseVo;
import com.metabuild.common.dto.PageQuery;
import com.metabuild.common.dto.PageResult;
import com.metabuild.common.exception.BusinessException;
import com.metabuild.common.exception.CommonErrorCodes;
import com.metabuild.common.exception.ConflictException;
import com.metabuild.common.exception.NotFoundException;
import com.metabuild.common.id.SnowflakeIdGenerator;
import com.metabuild.common.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 仓库领域服务。
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class WarehouseService {

    private final WarehouseRepository warehouseRepository;
    private final CurrentUser currentUser;
    private final SnowflakeIdGenerator idGenerator;

    /**
     * 分页查询仓库列表。
     */
    public PageResult<WarehouseVo> list(WarehouseQry query, PageQuery pageQuery) {
        return warehouseRepository.findPage(query, pageQuery);
    }

    /**
     * 查询仓库详情。
     */
    public WarehouseDetailVo detail(Long id) {
        return warehouseRepository.findById(id)
            .orElseThrow(() -> new NotFoundException(WarehouseErrorCodes.NOT_FOUND, id));
    }

    /**
     * 创建仓库（默认启用）。
     */
    @Transactional
    public WarehouseDetailVo create(WarehouseCreateCmd cmd) {
        if (warehouseRepository.existsByCode(cmd.code(), null)) {
            throw new ConflictException(WarehouseErrorCodes.CODE_DUPLICATE, cmd.code());
        }

        Long userId = currentUser.userId();
        Long warehouseId = idGenerator.nextId();

        warehouseRepository.insert(
            warehouseId,
            0L,
            cmd.code(),
            cmd.name(),
            emptyToNull(cmd.address()),
            emptyToNull(cmd.contactName()),
            emptyToNull(cmd.contactPhone()),
            (short) WarehouseStatus.ENABLED.code(),
            emptyToNull(cmd.remark()),
            currentUser.deptId() != null ? currentUser.deptId() : 0L,
            userId
        );

        log.info("创建仓库: warehouseId={}, code={}", warehouseId, cmd.code());
        return detail(warehouseId);
    }

    /**
     * 更新仓库（编码/名称/地址/联系人/状态，乐观锁）。
     */
    @Transactional
    public WarehouseDetailVo update(Long id, WarehouseUpdateCmd cmd) {
        var existing = warehouseRepository.findSnapshotById(id)
            .orElseThrow(() -> new NotFoundException(WarehouseErrorCodes.NOT_FOUND, id));

        if (warehouseRepository.existsByCode(cmd.code(), id)) {
            throw new ConflictException(WarehouseErrorCodes.CODE_DUPLICATE, cmd.code());
        }

        short status = cmd.status() != null ? cmd.status() : existing.status();
        if (cmd.status() != null && !WarehouseStatus.isValid(cmd.status())) {
            throw new BusinessException(WarehouseErrorCodes.INVALID_STATUS);
        }

        int updated = warehouseRepository.update(
            id,
            cmd.code(),
            cmd.name(),
            emptyToNull(cmd.address()),
            emptyToNull(cmd.contactName()),
            emptyToNull(cmd.contactPhone()),
            emptyToNull(cmd.remark()),
            status,
            cmd.version(),
            currentUser.userIdOrSystem()
        );

        if (updated == 0) {
            throw new ConflictException(CommonErrorCodes.CONCURRENT_MODIFICATION);
        }

        log.info("更新仓库: warehouseId={}", id);
        return detail(id);
    }

    /**
     * 删除仓库。
     */
    @Transactional
    public void delete(Long id) {
        warehouseRepository.findSnapshotById(id)
            .orElseThrow(() -> new NotFoundException(WarehouseErrorCodes.NOT_FOUND, id));
        warehouseRepository.deleteById(id);
        log.info("删除仓库: warehouseId={}", id);
    }

    private static String emptyToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
