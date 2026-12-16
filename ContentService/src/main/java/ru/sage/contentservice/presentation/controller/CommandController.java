package ru.sage.contentservice.presentation.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
@RequestMapping("/api/v1/commands")
public class CommandController {

    @PostMapping
    public void main() {
        
    }
}
