package com.metabuild.admin.file;

import com.metabuild.platform.file.domain.FileService;
import com.metabuild.platform.file.web.FileController;
import com.metabuild.schema.tables.records.MbFileMetadataRecord;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockHttpServletResponse;

import java.io.ByteArrayInputStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * FileController 内联查看端点单元测试。
 *
 * <p>纯单元测试（不起 Spring 上下文、不依赖 Sa-Token）——直接构造 Controller + Mockito 桩 FileService，
 * 用 MockHttpServletResponse 断言响应头。因为 {@code @RequirePermission} 切面依赖 Sa-Token 静态
 * {@code StpUtil.isLogin()}，MockMvc 全链路测受保护端点会先撞 401，故响应头行为用 Controller 单测验证。
 */
class FileControllerViewTest {

    private MbFileMetadataRecord metadata(String name, String contentType, long size) {
        MbFileMetadataRecord r = new MbFileMetadataRecord();
        r.setOriginalName(name);
        r.setContentType(contentType);
        r.setFileSize(size);
        r.setFilePath("ab/cd/abcd1234");
        return r;
    }

    @Test
    void view_pdf_sets_inline_disposition() throws Exception {
        FileService svc = mock(FileService.class);
        when(svc.getMetadata(1L)).thenReturn(metadata("试卷.pdf", "application/pdf", 3));
        when(svc.download(1L)).thenReturn(new ByteArrayInputStream(new byte[] {1, 2, 3}));
        FileController controller = new FileController(svc);
        MockHttpServletResponse response = new MockHttpServletResponse();

        controller.view(1L, response);

        assertThat(response.getHeader(HttpHeaders.CONTENT_DISPOSITION)).startsWith("inline;");
        assertThat(response.getContentType()).isEqualTo("application/pdf");
    }

    @Test
    void view_unsafe_type_falls_back_to_attachment() throws Exception {
        FileService svc = mock(FileService.class);
        when(svc.getMetadata(2L)).thenReturn(metadata("data.zip", "application/zip", 3));
        when(svc.download(2L)).thenReturn(new ByteArrayInputStream(new byte[] {1, 2, 3}));
        FileController controller = new FileController(svc);
        MockHttpServletResponse response = new MockHttpServletResponse();

        controller.view(2L, response);

        assertThat(response.getHeader(HttpHeaders.CONTENT_DISPOSITION)).startsWith("attachment;");
    }

    @Test
    void download_still_uses_attachment() throws Exception {
        FileService svc = mock(FileService.class);
        when(svc.getMetadata(3L)).thenReturn(metadata("试卷.pdf", "application/pdf", 3));
        when(svc.download(3L)).thenReturn(new ByteArrayInputStream(new byte[] {1, 2, 3}));
        FileController controller = new FileController(svc);
        MockHttpServletResponse response = new MockHttpServletResponse();

        controller.download(3L, response);

        assertThat(response.getHeader(HttpHeaders.CONTENT_DISPOSITION)).startsWith("attachment;");
    }
}
