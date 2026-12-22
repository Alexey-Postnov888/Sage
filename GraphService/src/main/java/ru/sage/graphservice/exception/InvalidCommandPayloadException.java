package ru.sage.graphservice.exception;

public class InvalidCommandPayloadException extends RuntimeException {

    public InvalidCommandPayloadException(String message) {
        super(message);
    }

    public InvalidCommandPayloadException(String message, Throwable cause) {
        super(message, cause);
    }
}