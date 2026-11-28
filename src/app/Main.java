package app;

import java.awt.Desktop;
import java.io.File;
import java.net.URI;

/**
 * Program entry point. Run it from the project folder (the one with data/ and web/ inside).
 * It loads every txt file, starts the Java web server and opens the browser.
 */
public class Main {
    public static void main(String[] args) throws Exception {
        if (!new File("web/index.html").exists()) {
            System.out.println("Please run Campusly from the project folder (where data/ and web/ are).");
            return;
        }
        ServiceHub hub = new ServiceHub();
        int port = hub.config.getInt("PORT", 8080);
        new HttpApiServer(hub).start(port);
        String url = "http://localhost:" + port;
        System.out.println("Campusly is running at " + url);
        System.out.println("Data folder: " + new File("data").getAbsolutePath());
        System.out.println(hub.ai.isConfigured() ? "AI: " + hub.ai.getProvider() + " key found in config.txt"
                                                  : "AI: no key in config.txt - AI features use the Java fallback");
        System.out.println("Press Ctrl+C to stop.");
        try {
            if (Desktop.isDesktopSupported() && Desktop.getDesktop().isSupported(Desktop.Action.BROWSE)) {
                Desktop.getDesktop().browse(new URI(url));
            }
        } catch (Exception e) {
            System.out.println("Open " + url + " in your browser.");
        }
    }
}
