package ru.sage.contentservice.presentation.controller;

import lombok.experimental.ExtensionMethod;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
//import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;
import ru.sage.contentservice.domain.usecase.FileUseCase;
import ru.sage.contentservice.presentation.mapper.FileInfoMapper;
import ru.sage.contentservice.presentation.model.FileInfoResponse;
import ru.sage.contentservice.presentation.model.FileUploadRequest;
import software.amazon.awssdk.services.s3.model.*;

import java.io.IOException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/files")
@ExtensionMethod(FileInfoMapper.class)
public class FileController {

    private final FileUseCase fileUseCase;

    @Autowired
    FileController(FileUseCase fileUseCase) {
        this.fileUseCase = fileUseCase;
    }

//    @PreAuthorize("@accessSecurity.hasRoleInNoteProject(#fileUploadRequest.noteId(), 'OWNER', 'EDITOR')")
    @PostMapping("/upload")
    public ResponseEntity<FileInfoResponse> upload(
            @ModelAttribute FileUploadRequest fileUploadRequest
    ) throws IOException {

        FileInfoResponse file = fileUseCase.uploadFile(fileUploadRequest.noteId(), fileUploadRequest.userId(), fileUploadRequest.file()).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(file));
    }

//    @PreAuthorize("@accessSecurity.hasRoleInFileProject(#file_id, 'OWNER', 'EDITOR', 'VIEWER')")
    @GetMapping("/download/{file_id}")
    public ResponseEntity<StreamingResponseBody> download(@PathVariable UUID file_id) {

        StreamingResponseBody body = fileUseCase.downloadFile(file_id);
        HeadObjectResponse head = fileUseCase.getHead(file_id);
        String encodedFileName = fileUseCase.getEncodedFilename(file_id);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename*=UTF-8''" + encodedFileName)
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .contentLength(head.contentLength())
                .body(body);
    }

//    @PreAuthorize("@accessSecurity.hasRoleInFileProject(#file_id, 'OWNER', 'EDITOR', 'VIEWER')")
    @GetMapping("/presigned-url/{file_id}")
    public ResponseEntity<String> getPresignedUrl(@PathVariable UUID file_id) {

        String presignedUrl = fileUseCase.getPresignedUrl(file_id);
        return ResponseEntity.of(Optional.ofNullable(presignedUrl));
    }

    //TODO сделать проверку на доступ глубже
    @GetMapping("/info")
    public ResponseEntity<List<FileInfoResponse>> getAllFilesInfo() {

        var filesInfo = fileUseCase.getAllFilesInfo().toPresentation();
        return ResponseEntity.of(Optional.ofNullable(filesInfo));
    }

//    @PreAuthorize("@accessSecurity.hasRoleInFileProject(#file_id, 'OWNER', 'EDITOR', 'VIEWER')")
    @GetMapping("/info/{file_id}")
    public ResponseEntity<FileInfoResponse> getFileInfoById(@PathVariable UUID file_id) {
        var fileInfo = fileUseCase.getFileInfoById(file_id).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(fileInfo));
    }

    //TODO сделать проверку на доступ глубже
    @GetMapping("/list")
    public ResponseEntity<List<String>> list(@RequestParam String bucket) {
        var list = fileUseCase.listFiles(bucket);
        return ResponseEntity.of(Optional.ofNullable(list));
    }

//    @PreAuthorize("@accessSecurity.hasRoleInFileProject(#file_id, 'OWNER', 'EDITOR')")
    @DeleteMapping("/delete/{file_id}")
    public ResponseEntity<UUID> delete(@PathVariable UUID file_id) {

        UUID id = fileUseCase.deleteFile(file_id);
        return ResponseEntity.of(Optional.ofNullable(id));
    }
}
