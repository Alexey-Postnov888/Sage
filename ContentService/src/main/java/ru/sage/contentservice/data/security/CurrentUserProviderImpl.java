//package ru.sage.contentservice.data.security;
//
//import org.springframework.security.core.context.SecurityContextHolder;
//import org.springframework.stereotype.Component;
//import ru.sage.contentservice.domain.security.CurrentUserProvider;
//
//@Component
//public class CurrentUserProviderImpl implements CurrentUserProvider {
//    @Override
//    public String getCurrentUserId() {
//        var authentication = SecurityContextHolder.getContext().getAuthentication();
//        if (authentication == null || !authentication.isAuthenticated()) {
//            return null;
//        }
//        return authentication.getName();
//    }
//}
