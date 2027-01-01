package io.github.popo54321.cycleapp;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** Gives the page its own files. On the internet it can only reach the relay that links two phones, and only uses it when asked to. */
final class PageClient extends WebViewClient {

    /** The same address as in js/link/relay.js. */
    private static final String RELAY_HOST = "cycle-link.r-artikhun.workers.dev";
    private static final String POLICY = "default-src 'self' 'unsafe-inline' data: blob:; connect-src 'self' https://" + RELAY_HOST + "; object-src 'none'; base-uri 'none'; form-action 'none'";

    private final MainActivity activity;

    PageClient(MainActivity activity) { this.activity = activity; }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        Uri address = request.getUrl();
        // Null lets the page ask the relay itself.
        if (RELAY_HOST.equals(address.getHost()) && "https".equals(address.getScheme()) && !request.isForMainFrame()) return null;
        if (!MainActivity.HOST.equals(address.getHost())) return notFound();
        String path = address.getPath();
        String name = path == null || path.length() < 2 ? "index.html" : path.substring(1);
        if (!PageCheck.safe(name)) return notFound();
        Map<String, String> headers = new HashMap<String, String>();
        headers.put("Cache-Control", "no-store");
        headers.put("Content-Security-Policy", POLICY);
        try {
            return new WebResourceResponse(typeOf(name), "utf-8", 200, "OK", headers, PageStore.open(activity, name));
        } catch (IOException e) {
            return notFound();
        }
    }

    /** Links to other sites open in the phone's browser. */
    @Override
    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        Uri address = request.getUrl();
        if (MainActivity.HOST.equals(address.getHost())) return false;
        openOutside(activity, address);
        return true;
    }

    static void openOutside(MainActivity activity, Uri address) {
        if (!"https".equals(address.getScheme())) return;
        try {
            activity.startActivity(new Intent(Intent.ACTION_VIEW, address));
        } catch (ActivityNotFoundException e) {
            // No browser on this phone.
        }
    }

    @Override
    public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
        return activity.pageStopped(detail);
    }

    private static WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
    }

    private static String typeOf(String name) {
        if (name.endsWith(".html")) return "text/html";
        if (name.endsWith(".js")) return "text/javascript";
        if (name.endsWith(".css")) return "text/css";
        if (name.endsWith(".svg")) return "image/svg+xml";
        if (name.endsWith(".png")) return "image/png";
        if (name.endsWith(".webmanifest") || name.endsWith(".json")) return "application/json";
        return "application/octet-stream";
    }
}
