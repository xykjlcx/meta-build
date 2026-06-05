package com.metabuild.platform.file.web;

import com.metabuild.infra.security.RequirePermission;
import com.metabuild.platform.file.api.vo.FileUploadVo;
import com.metabuild.platform.file.domain.FileService;
import com.metabuild.schema.tables.records.MbFileMetadataRecord;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.util.StreamUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Set;

/**
 * 文件管理 Controller（上传/下载/在线查看/删除）。
 */
@RestController
@RequestMapping("/api/v1/files")
@RequiredArgsConstructor
public class FileController {

    /**
     * 允许内联（inline）渲染的安全 MIME 类型白名单。
     *
     * <p>仅对 PDF + 栅格图片放行 inline，避免 SVG/HTML 等可执行脚本类型内联渲染导致 XSS（防御纵深）。
     * 其余类型即便走 view 端点也回退 attachment（强制下载）。
     */
    private static final Set<String> INLINE_SAFE_TYPES = Set.of(
        "application/pdf", "image/png", "image/jpeg", "image/gif", "image/webp");

    private final FileService fileService;

    /**
     * 上传文件（multipart/form-data）。
     */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @RequirePermission("file:file:upload")
    public FileUploadVo upload(@RequestParam("file") MultipartFile file) {
        return fileService.upload(file);
    }

    /**
     * 下载文件（流式传输）。
     */
    @GetMapping("/{id}/download")
    @RequirePermission("file:file:download")
    public void download(@PathVariable Long id, HttpServletResponse response) throws IOException {
        MbFileMetadataRecord metadata = fileService.getMetadata(id);
        String encodedName = URLEncoder.encode(metadata.getOriginalName(), StandardCharsets.UTF_8)
            .replace("+", "%20");

        response.setContentType(metadata.getContentType() != null
            ? metadata.getContentType() : MediaType.APPLICATION_OCTET_STREAM_VALUE);
        response.setHeader(HttpHeaders.CONTENT_DISPOSITION,
            "attachment; filename*=UTF-8''" + encodedName);
        response.setContentLengthLong(metadata.getFileSize());

        try (InputStream in = fileService.download(id)) {
            StreamUtils.copy(in, response.getOutputStream());
        }
    }

    /**
     * 在线查看文件（流式传输，内联渲染）。
     *
     * <p>与 {@link #download} 唯一区别是对安全类型（{@link #INLINE_SAFE_TYPES}）使用
     * {@code Content-Disposition: inline}，使浏览器内联渲染（如 PDF 走原生查看器）而非强制下载。
     * 非安全类型回退 attachment。
     */
    @GetMapping("/{id}/view")
    @RequirePermission("file:file:view")
    public void view(@PathVariable Long id, HttpServletResponse response) throws IOException {
        MbFileMetadataRecord metadata = fileService.getMetadata(id);
        String contentType = metadata.getContentType() != null
            ? metadata.getContentType() : MediaType.APPLICATION_OCTET_STREAM_VALUE;
        String encodedName = URLEncoder.encode(metadata.getOriginalName(), StandardCharsets.UTF_8)
            .replace("+", "%20");
        String disposition = INLINE_SAFE_TYPES.contains(contentType) ? "inline" : "attachment";

        response.setContentType(contentType);
        response.setHeader(HttpHeaders.CONTENT_DISPOSITION,
            disposition + "; filename*=UTF-8''" + encodedName);
        response.setContentLengthLong(metadata.getFileSize());

        try (InputStream in = fileService.download(id)) {
            StreamUtils.copy(in, response.getOutputStream());
        }
    }

    /**
     * 删除文件。
     */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @RequirePermission("file:file:delete")
    public void delete(@PathVariable Long id) {
        fileService.delete(id);
    }
}
