package ru.sage.contentservice.presentation.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
//import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

@RestControllerAdvice
public class CustomExceptionHandler extends ResponseEntityExceptionHandler {

//    @ExceptionHandler(AccessDeniedException.class)
//    ProblemDetail handleAccessDeniedException(AccessDeniedException e) {
//        return ProblemDetail.forStatusAndDetail(
//                HttpStatus.FORBIDDEN,
//                        "У вас нет прав для выполнения этого действия"
//        );
//    }

    @ExceptionHandler(Exception.class)
    ProblemDetail handleException(Exception e) {
        return ProblemDetail.forStatusAndDetail(
                HttpStatus.INTERNAL_SERVER_ERROR,
                e.getMessage() != null ? e.getMessage() : "Unknown error"
        );
    }
}
