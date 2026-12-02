package com.ferreteriaguillermo.movil;

import android.app.*;
import android.os.*;
import android.content.*;
import android.graphics.Color;
import android.net.Uri;
import android.print.PrintManager;
import android.view.*;
import android.webkit.*;
import android.widget.*;

/** Android client for the existing React / Spring application. No private API keys. */
public class MainActivity extends Activity {
    private LinearLayout root;
    private WebView web;
    private ProgressBar progress;
    private String base;
    private ValueCallback<Uri[]> upload;
    private PermissionRequest pendingCamera;
    private boolean pendingCapture;
    private final Uri captureUri=Uri.parse("content://com.ferreteriaguillermo.movil.capture/capture.jpg");
    private static final int ORANGE = Color.rgb(194, 65, 12);
    private static final String SERVER_URL = "https://education-sacramento-moses-share.trycloudflare.com";

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        base = SERVER_URL;
        open(base + "/login");
    }

    private int dp(int value) { return (int) (value * getResources().getDisplayMetrics().density); }
    private void layout() {
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.rgb(248, 250, 252));
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
            } else v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(), insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        setContentView(root);
        root.requestApplyInsets();
    }
    private TextView text(LinearLayout parent, String value, int size) {
        TextView t = new TextView(this); t.setText(value); t.setTextSize(size);
        t.setTextColor(Color.rgb(15, 23, 42)); t.setPadding(0, dp(8), 0, dp(12));
        parent.addView(t); return t;
    }
    private Button button(LinearLayout parent, String label, Runnable click) {
        Button b = new Button(this); b.setText(label); b.setAllCaps(false);
        b.setOnClickListener(v -> click.run()); parent.addView(b); return b;
    }
    private void destroyWeb() {
        if(pendingCamera!=null){pendingCamera.deny();pendingCamera=null;}
        pendingCapture=false;
        if (upload != null) { upload.onReceiveValue(null); upload = null; }
        if (web != null) { web.stopLoading(); web.destroy(); web = null; }
    }
    private boolean sameOrigin(Uri target) {
        Uri origin = Uri.parse(base);
        return origin.getScheme().equals(target.getScheme()) && origin.getHost().equalsIgnoreCase(target.getHost()==null ? "" : target.getHost()) && port(origin)==port(target);
    }
    private int port(Uri u) { return u.getPort()!=-1 ? u.getPort() : ("https".equals(u.getScheme()) ? 443 : 80); }
    private void external(Uri uri) {
        String s = uri.getScheme();
        if (!"https".equals(s) && !"http".equals(s) && !"tel".equals(s) && !"mailto".equals(s) && !"whatsapp".equals(s)) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE)); }
        catch (ActivityNotFoundException e) { Toast.makeText(this, "No hay una aplicación para abrir este enlace.", Toast.LENGTH_LONG).show(); }
    }
    private void open(String url) {
        destroyWeb(); layout();
        LinearLayout bar = new LinearLayout(this); root.addView(bar);
        TextView title = new TextView(this); title.setText("GUILLERMO"); title.setTextColor(ORANGE); title.setTextSize(18); title.setTypeface(null,1); title.setPadding(dp(12),dp(14),0,dp(10));
        bar.addView(title, new LinearLayout.LayoutParams(0, -2, 1));
        Button menu = button(bar, "Menú", () -> menu()); menu.setContentDescription("Opciones de navegación y configuración");
        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal); root.addView(progress, new LinearLayout.LayoutParams(-1, dp(3)));
        web = new WebView(this); root.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
        web.addJavascriptInterface(new ReceiptDownloads(),"AndroidReceipts");
        WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW); s.setSupportMultipleWindows(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        CookieManager.getInstance().setAcceptCookie(true); CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (!request.isForMainFrame()) return false;
                if (sameOrigin(request.getUrl())) return false;
                external(request.getUrl()); return true;
            }
            @Override public void onPageFinished(WebView view, String finished) { CookieManager.getInstance().flush(); }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) connectionError(); }
            @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse response) { if (r.isForMainFrame() && response.getStatusCode()>=400) connectionError(); }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView view, int value) { progress.setProgress(value); progress.setVisibility(value==100 ? View.GONE : View.VISIBLE); }
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (upload != null) upload.onReceiveValue(null); upload = callback;
                if(params.isCaptureEnabled()) {
                    if(checkSelfPermission(android.Manifest.permission.CAMERA)==android.content.pm.PackageManager.PERMISSION_GRANTED)launchCamera();
                    else {pendingCapture=true;requestPermissions(new String[]{android.Manifest.permission.CAMERA},201);}
                    return true;
                }
                String mime="image/*";
                if(params.getAcceptTypes()!=null)for(String accepted:params.getAcceptTypes())if(accepted.contains("pdf"))mime="application/pdf";
                Intent pick = new Intent(Intent.ACTION_GET_CONTENT); pick.setType(mime); pick.addCategory(Intent.CATEGORY_OPENABLE);
                try { startActivityForResult(Intent.createChooser(pick, "Seleccionar imagen"), 101); }
                catch (ActivityNotFoundException e) { upload.onReceiveValue(null); upload=null; }
                return true;
            }
            @Override public void onPermissionRequest(PermissionRequest request) {
                runOnUiThread(()->{
                    if(!sameOrigin(request.getOrigin()) || !java.util.Arrays.asList(request.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)){request.deny();return;}
                    if(checkSelfPermission(android.Manifest.permission.CAMERA)==android.content.pm.PackageManager.PERMISSION_GRANTED)request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                    else {if(pendingCamera!=null)pendingCamera.deny();pendingCamera=request;requestPermissions(new String[]{android.Manifest.permission.CAMERA},201);}
                });
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest request){if(pendingCamera==request)pendingCamera=null;}
        });
        web.setDownloadListener((u,a,c,m,l) -> external(Uri.parse(u)));
        web.loadUrl(url);
    }
    private void connectionError() {
        if (isFinishing()) return;
        destroyWeb(); layout();
        LinearLayout body = new LinearLayout(this); body.setOrientation(1); body.setPadding(dp(24),dp(36),dp(24),dp(24)); root.addView(body);
        text(body, "No se pudo abrir el sistema", 24);
        text(body, "Comprueba tu conexión a Internet y vuelve a intentarlo. Si continúa, el servicio puede estar temporalmente fuera de línea.", 16);
        button(body, "Reintentar", () -> open(base + "/login"));
    }
    private void menu() {
        new AlertDialog.Builder(this).setTitle("Ferretería Guillermo").setItems(new String[]{"Inicio", "Catálogo", "Carrito", "Mis pedidos", "Iniciar sesión", "Acceso administrador", "Recargar", "Imprimir / guardar PDF"}, (d,which) -> {
            String[] paths = {"/", "/catalogo", "/carrito", "/mis-pedidos", "/login", "/admin/login"};
            if (which<6) web.loadUrl(base+paths[which]);
            else if (which==6) web.reload();
            else if (which==7) ((PrintManager)getSystemService(PRINT_SERVICE)).print("Boleta Guillermo", web.createPrintDocumentAdapter("Guillermo"), null);

        }).show();
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request,result,data);
        if (request==101 && upload!=null) { upload.onReceiveValue(result==RESULT_OK && data!=null && data.getData()!=null ? new Uri[]{data.getData()} : null); upload=null; }
        if (request==102 && upload!=null) { upload.onReceiveValue(result==RESULT_OK ? new Uri[]{captureUri} : null);upload=null; }
    }
    private void launchCamera(){
        pendingCapture=false;
        Intent camera=new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);
        camera.putExtra(android.provider.MediaStore.EXTRA_OUTPUT,captureUri);
        camera.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        camera.setClipData(ClipData.newRawUri("Foto de producto",captureUri));
        try{startActivityForResult(camera,102);}catch(ActivityNotFoundException|SecurityException error){if(upload!=null){upload.onReceiveValue(null);upload=null;}Toast.makeText(this,"No se pudo abrir la cámara. Puedes subir una imagen desde tu galería.",Toast.LENGTH_LONG).show();}
    }
    public class ReceiptDownloads {
        @JavascriptInterface public void downloadPdf(String path,String token){
            runOnUiThread(()->{
                String current=web==null?null:web.getUrl();
                if(current==null||!sameOrigin(Uri.parse(current))||path==null||!path.matches("/api/(admin/)?orders/[0-9]+/billing/pdf"))return;
                if(token!=null&&(token.length()>512||token.contains("\r")||token.contains("\n")))return;
                try{
                    String url=base+path;
                    DownloadManager.Request request=new DownloadManager.Request(Uri.parse(url));
                    String cookies=CookieManager.getInstance().getCookie(url);if(cookies!=null)request.addRequestHeader("Cookie",cookies);
                    if(token!=null&&!token.isEmpty())request.addRequestHeader("Authorization","Bearer "+token);
                    request.setTitle("Comprobante Ferretería Guillermo");request.setMimeType("application/pdf");
                    request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                    request.setDestinationInExternalFilesDir(MainActivity.this,android.os.Environment.DIRECTORY_DOWNLOADS,"comprobante-"+System.currentTimeMillis()+".pdf");
                    ((DownloadManager)getSystemService(DOWNLOAD_SERVICE)).enqueue(request);
                    Toast.makeText(MainActivity.this,"Descargando comprobante. Revisa la notificación al terminar.",Toast.LENGTH_LONG).show();
                }catch(Exception error){Toast.makeText(MainActivity.this,"No se pudo descargar el comprobante. Inténtalo nuevamente.",Toast.LENGTH_LONG).show();}
            });
        }
    }
    @Override public void onRequestPermissionsResult(int request,String[] permissions,int[] grants){
        super.onRequestPermissionsResult(request,permissions,grants);
        if(request!=201)return;
        boolean granted=grants.length>0&&grants[0]==android.content.pm.PackageManager.PERMISSION_GRANTED;
        if(pendingCapture){if(granted)launchCamera();else{pendingCapture=false;if(upload!=null){upload.onReceiveValue(null);upload=null;}}}
        if(pendingCamera!=null){if(granted)pendingCamera.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});else pendingCamera.deny();pendingCamera=null;}
    }
    @Override public void onBackPressed() { if (web!=null && web.canGoBack()) web.goBack(); else super.onBackPressed(); }
    @Override protected void onPause() { if(web!=null) { web.onPause(); CookieManager.getInstance().flush(); } super.onPause(); }
    @Override protected void onResume() { super.onResume(); if(web!=null) web.onResume(); }
    @Override protected void onDestroy() { destroyWeb(); super.onDestroy(); }
}
