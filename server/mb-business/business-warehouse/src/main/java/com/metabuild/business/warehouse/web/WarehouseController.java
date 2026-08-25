package com.metabuild.business.warehouse.web;

import com.metabuild.business.warehouse.api.cmd.WarehouseCreateCmd;
import com.metabuild.business.warehouse.api.cmd.WarehouseUpdateCmd;
import com.metabuild.business.warehouse.api.qry.WarehouseQry;
import com.metabuild.business.warehouse.api.vo.WarehouseDetailVo;
import com.metabuild.business.warehouse.api.vo.WarehouseVo;
import com.metabuild.business.warehouse.domain.warehouse.WarehouseService;
import com.metabuild.common.dto.PageResult;
import com.metabuild.common.log.OperationLog;
import com.metabuild.infra.security.RequirePermission;
import com.metabuild.infra.web.pagination.PaginationPolicy;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

/**
 * 仓库管理 Controller。
 */
@Slf4j
@Tag(name = "仓库管理", description = "仓库主数据的 CRUD")
@RestController
@RequestMapping("/api/v1/warehouses")
@RequiredArgsConstructor
public class WarehouseController {

    private final WarehouseService warehouseService;
    private final PaginationPolicy paginationPolicy;

    @Operation(summary = "分页查询仓库列表")
    @GetMapping
    @RequirePermission("warehouse:warehouse:list")
    public PageResult<WarehouseVo> list(@ParameterObject WarehouseListRequestDto request) {
        var query = new WarehouseQry(request.getStatus(), request.getKeyword());
        return warehouseService.list(query, paginationPolicy.normalize(request));
    }

    @Operation(summary = "查询仓库详情")
    @GetMapping("/{id}")
    @RequirePermission("warehouse:warehouse:detail")
    public WarehouseDetailVo detail(@Parameter(description = "仓库 ID") @PathVariable Long id) {
        return warehouseService.detail(id);
    }

    @Operation(summary = "创建仓库")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @RequirePermission("warehouse:warehouse:create")
    @OperationLog(module = "warehouse", operation = "创建仓库")
    public WarehouseDetailVo create(@Valid @RequestBody WarehouseCreateCmd cmd) {
        return warehouseService.create(cmd);
    }

    @Operation(summary = "更新仓库")
    @PutMapping("/{id}")
    @RequirePermission("warehouse:warehouse:update")
    @OperationLog(module = "warehouse", operation = "编辑仓库")
    public WarehouseDetailVo update(
        @Parameter(description = "仓库 ID") @PathVariable Long id,
        @Valid @RequestBody WarehouseUpdateCmd cmd
    ) {
        return warehouseService.update(id, cmd);
    }

    @Operation(summary = "删除仓库")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @RequirePermission("warehouse:warehouse:delete")
    @OperationLog(module = "warehouse", operation = "删除仓库")
    public void delete(@Parameter(description = "仓库 ID") @PathVariable Long id) {
        warehouseService.delete(id);
    }
}
