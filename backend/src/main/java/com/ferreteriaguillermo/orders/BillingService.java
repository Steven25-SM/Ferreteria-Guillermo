package com.ferreteriaguillermo.orders;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.OffsetDateTime;
import java.util.*;

/** Stores buyer instructions and mails an operator-attached PDF. Does not impersonate SUNAT or issue tax documents. */
@Service
public class BillingService {
    private final JdbcTemplate db;private final ObjectProvider<JavaMailSender> sender;private final Environment environment;
    private final Path directory;private final boolean mailEnabled;private final String from,issuerRuc,issuerName;
    public BillingService(JdbcTemplate db,ObjectProvider<JavaMailSender> sender,Environment environment,
        @Value("${billing.documents-dir}")String directory,@Value("${billing.mail-enabled:false}")boolean enabled,
        @Value("${billing.mail-from:}")String from,@Value("${billing.issuer-ruc:}")String ruc,@Value("${billing.issuer-name:}")String name){
        this.db=db;this.sender=sender;this.environment=environment;this.directory=Path.of(directory).toAbsolutePath().normalize();this.mailEnabled=enabled;this.from=from;this.issuerRuc=ruc;this.issuerName=name;
    }
    public record Details(Long orderId,String kind,String email,String buyerName,String buyerDocument,String buyerAddress,String documentNumber,boolean hasPdf,String emailStatus,String emailError,OffsetDateTime sentAt,String issuerRuc,String issuerName,boolean emailConfigured){}
    public void saveBuyer(Long orderId,String kind,String email,String name,String document,String address){
        kind=kind==null||kind.isBlank()?"BOLETA":kind.trim().toUpperCase(Locale.ROOT);
        if(!Set.of("BOLETA","FACTURA").contains(kind))bad("Selecciona boleta o factura");
        if(email==null||email.length()>255||!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$"))bad("Ingresa un correo válido para recibir el comprobante");
        if(name==null||name.isBlank()||name.length()>160)bad("Ingresa el nombre o razón social del comprador");
        document=document==null?"":document.trim();address=address==null?"":address.trim();
        if(address.length()>300)bad("La dirección debe tener hasta 300 caracteres");
        if("FACTURA".equals(kind)&&(!document.matches("[0-9]{11}")||address.isBlank()))bad("Para factura ingresa RUC de 11 dígitos y dirección fiscal");
        if("BOLETA".equals(kind)&&!document.isEmpty()&&!document.matches("[0-9]{8}|[0-9]{11}"))bad("Ingresa un DNI de 8 dígitos o RUC de 11 dígitos");
        db.update("""
            INSERT INTO order_billing(order_id,kind,email,buyer_name,buyer_document,buyer_address)
            VALUES(?,?,?,?,?,?) ON CONFLICT(order_id) DO UPDATE SET kind=EXCLUDED.kind,email=EXCLUDED.email,
             buyer_name=EXCLUDED.buyer_name,buyer_document=EXCLUDED.buyer_document,buyer_address=EXCLUDED.buyer_address
            WHERE order_billing.pdf_key IS NULL
            """,orderId,kind,email.trim(),name.trim(),document,address);
    }
    public void ensure(Long orderId){
        db.update("""
            INSERT INTO order_billing(order_id,kind,email,buyer_name)
            SELECT o.id,'BOLETA',u.email,u.name FROM orders o JOIN app_users u ON u.id=o.user_id WHERE o.id=?
            ON CONFLICT(order_id) DO NOTHING
            """,orderId);
    }
    public Details details(Long orderId){
        ensure(orderId);
        return db.query("SELECT * FROM order_billing WHERE order_id=?",(rs,n)->new Details(orderId,rs.getString("kind"),rs.getString("email"),rs.getString("buyer_name"),rs.getString("buyer_document"),rs.getString("buyer_address"),rs.getString("document_number"),rs.getString("pdf_key")!=null,rs.getString("email_status"),rs.getString("email_error"),rs.getObject("email_sent_at",OffsetDateTime.class),issuerRuc,issuerName,configured()),orderId).stream().findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"No hay datos del comprador"));
    }
    public boolean configured(){return mailEnabled&&!from.isBlank()&&!environment.getProperty("spring.mail.host","").isBlank()&&sender.getIfAvailable()!=null;}
    public void onDelivered(Long orderId){
        ensure(orderId);
        db.update("""
            UPDATE order_billing SET email_status=CASE WHEN email_sent_at IS NOT NULL THEN 'SENT'
             WHEN pdf_key IS NULL THEN 'WAITING_DOCUMENT' ELSE ? END,email_next_attempt=NOW() WHERE order_id=?
            """,configured()?"QUEUED":"PENDING_EMAIL_CONFIG",orderId);
    }
    @Transactional public Details attach(Long orderId,MultipartFile pdf,String number,boolean emittedInSunat){
        ensure(orderId);
        var row=db.queryForMap("SELECT o.status,o.payment_status,b.email_sent_at FROM orders o JOIN order_billing b ON b.order_id=o.id WHERE o.id=? FOR UPDATE OF b",orderId);
        if(!"CONFIRMED".equals(row.get("payment_status")))bad("Verifica el pago antes de adjuntar un comprobante");
        if(row.get("email_sent_at")!=null)throw new ResponseStatusException(HttpStatus.CONFLICT,"El comprobante ya fue enviado. No se puede reemplazar desde este pedido.");
        if(!emittedInSunat)bad("Confirma que adjuntas el documento emitido en SUNAT; el sistema no lo emite por sí mismo");
        number=number==null?"":number.trim().toUpperCase(Locale.ROOT);
        if(!number.matches("[A-Z0-9]{1,8}-[0-9]{1,12}"))bad("Ingresa la serie y número del comprobante, por ejemplo E001-123");
        if(pdf.isEmpty()||pdf.getSize()>5*1024*1024)bad("Adjunta un PDF de hasta 5 MB");
        try{
            byte[] bytes=pdf.getBytes();
            if(bytes.length<5||!new String(bytes,0,5,StandardCharsets.US_ASCII).equals("%PDF-"))bad("El archivo no es un PDF");
            String key=HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes))+".pdf";
            Files.createDirectories(directory);Path path=directory.resolve(key);
            if(!Files.exists(path))Files.write(path,bytes,StandardOpenOption.CREATE_NEW);
            String state="COMPLETED".equals(row.get("status"))?(configured()?"QUEUED":"PENDING_EMAIL_CONFIG"):"WAITING_DELIVERY";
            db.update("UPDATE order_billing SET document_number=?,pdf_key=?,uploaded_at=NOW(),email_status=?,email_attempts=0,email_error=NULL,email_next_attempt=NOW() WHERE order_id=?",number,key,state,orderId);
            return details(orderId);
        }catch(ResponseStatusException error){throw error;}catch(Exception error){throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,"No se pudo guardar el PDF");}
    }
    public Path pdf(Long orderId){
        var keys=db.queryForList("SELECT pdf_key FROM order_billing WHERE order_id=?",String.class,orderId);
        String key=keys.isEmpty()?null:keys.get(0);
        if(key==null||!key.matches("[a-f0-9]{64}\\.pdf"))throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Todavía no se adjuntó el PDF emitido en SUNAT");
        Path path=directory.resolve(key);if(!Files.isRegularFile(path))throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Archivo no disponible");return path;
    }
    @Transactional public Details retry(Long orderId){
        var detail=details(orderId);if(detail.sentAt()!=null)return detail;
        db.update("UPDATE order_billing SET email_attempts=0,email_error=NULL WHERE order_id=?",orderId);
        String status=db.queryForObject("SELECT status FROM orders WHERE id=?",String.class,orderId);
        if("COMPLETED".equals(status))onDelivered(orderId);
        return details(orderId);
    }
    @Scheduled(fixedDelayString="${billing.dispatch-delay-ms:15000}") @Transactional
    public void dispatch(){
        if(!configured())return;
        var ids=db.queryForList("""
            SELECT b.order_id FROM order_billing b JOIN orders o ON o.id=b.order_id
            WHERE o.status='COMPLETED' AND o.payment_status='CONFIRMED' AND b.pdf_key IS NOT NULL
             AND b.email_sent_at IS NULL AND b.email_attempts<5
             AND b.email_status IN ('QUEUED','PENDING_EMAIL_CONFIG','EMAIL_FAILED')
             AND (b.email_next_attempt IS NULL OR b.email_next_attempt<=NOW())
            ORDER BY b.order_id LIMIT 1 FOR UPDATE OF b SKIP LOCKED
            """,Long.class);
        if(ids.isEmpty())return;Long id=ids.get(0);Details detail=details(id);
        db.update("UPDATE order_billing SET email_status='SENDING',email_attempts=email_attempts+1 WHERE order_id=?",id);
        try{
            JavaMailSender mail=sender.getObject();var message=mail.createMimeMessage();var helper=new MimeMessageHelper(message,true,"UTF-8");
            helper.setFrom(from);helper.setTo(detail.email());helper.setSubject(detail.kind()+" "+detail.documentNumber()+" · "+issuerName);
            helper.setText("Hola "+detail.buyerName()+",\n\nAdjuntamos el comprobante proporcionado por la administración para tu pedido #"+id+" entregado.\nNombre comercial: "+issuerName+"\nRUC informado: "+issuerRuc+"\n\nGracias por tu compra.\nEste correo no acredita por sí mismo la validación del documento por SUNAT.");
            helper.addAttachment(detail.documentNumber()+".pdf",pdf(id).toFile());
            message.setHeader("Message-ID","<guillermo-order-"+id+"-receipt@ferreteria.local>");mail.send(message);
            db.update("UPDATE order_billing SET email_status='SENT',email_sent_at=NOW(),email_error=NULL WHERE order_id=?",id);
        }catch(Exception error){db.update("UPDATE order_billing SET email_status='EMAIL_FAILED',email_error='No se pudo enviar. Revisa SMTP y reintenta.',email_next_attempt=NOW()+INTERVAL '5 minutes' WHERE order_id=?",id);}
    }
    private static void bad(String message){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,message);}
}
