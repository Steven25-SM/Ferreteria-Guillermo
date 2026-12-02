package com.ferreteriaguillermo.orders;

import com.ferreteriaguillermo.auth.UserRepository;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import java.util.Objects;

@RestController
public class BillingController {
    private final BillingService billing;private final OrderRepository orders;private final UserRepository users;
    public BillingController(BillingService billing,OrderRepository orders,UserRepository users){this.billing=billing;this.orders=orders;this.users=users;}
    private void owner(Long id,Authentication auth){
        if(auth==null)throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        var user=users.findByEmailIgnoreCase(auth.getName()).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        var order=orders.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
        if(!Objects.equals(order.userId,user.id))throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
    @GetMapping("/api/orders/{id}/billing") public BillingService.Details customer(@PathVariable Long id,Authentication auth){owner(id,auth);return billing.details(id);}
    @GetMapping("/api/admin/orders/{id}/billing") public BillingService.Details admin(@PathVariable Long id){return billing.details(id);}
    @PostMapping("/api/admin/orders/{id}/billing/pdf") public BillingService.Details attach(@PathVariable Long id,@RequestParam MultipartFile file,@RequestParam String number,@RequestParam boolean emittedInSunat){return billing.attach(id,file,number,emittedInSunat);}
    @PostMapping("/api/admin/orders/{id}/billing/retry") public BillingService.Details retry(@PathVariable Long id){return billing.retry(id);}
    private ResponseEntity<FileSystemResource> download(Long id){return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF).header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename=\"comprobante-"+id+".pdf\"").body(new FileSystemResource(billing.pdf(id)));}
    @GetMapping("/api/orders/{id}/billing/pdf") public ResponseEntity<FileSystemResource> customerPdf(@PathVariable Long id,Authentication auth){owner(id,auth);return download(id);}
    @GetMapping("/api/admin/orders/{id}/billing/pdf") public ResponseEntity<FileSystemResource> adminPdf(@PathVariable Long id){return download(id);}
}
