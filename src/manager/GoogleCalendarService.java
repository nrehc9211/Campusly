package manager;

import exception.ArrayFullException;
import exception.CalendarSyncException;
import exception.InvalidInputException;
import exception.NotFoundException;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import model.User;
import util.FileManager;
import util.IcsReader;
import util.TextUtil;

/**
 * Connects a student's Google Calendar (read only). Google gives every calendar a
 * "Secret address in iCal format"; Java downloads it and copies the events from 30 days ago to 180 days ahead.
 * user_calendars.txt (project folder, git-ignored, never submit it): userId|secret address
 */
public class GoogleCalendarService {
    private static final String PREFIX = "https://calendar.google.com/calendar/ical/";
    private static final int MAX_LINKS = 200;
    private static final int MAX_BYTES = 8 * 1024 * 1024;

    private final CalendarManager calendar;
    private String[] userIds = new String[MAX_LINKS];
    private String[] urls = new String[MAX_LINKS];
    private String[] syncedAt = new String[MAX_LINKS];     // "" = not since the program started; not saved
    private int linkCount = 0;

    public GoogleCalendarService(CalendarManager calendar) {
        this.calendar = calendar;
    }

    public void load() {
        linkCount = 0;
        String[] lines = FileManager.readLines(FileManager.USER_CALENDARS_FILE);
        for (int i = 0; i < lines.length && linkCount < MAX_LINKS; i++) {
            String[] f = TextUtil.fields(lines[i]);
            if (f.length == 2 && f[1].startsWith(PREFIX)) {
                userIds[linkCount] = f[0];
                urls[linkCount] = f[1];
                syncedAt[linkCount] = "";
                linkCount++;
            }
        }
    }

    private void save() {
        String[] lines = new String[linkCount];
        for (int i = 0; i < linkCount; i++) {
            lines[i] = TextUtil.join(userIds[i], urls[i]);
        }
        FileManager.writeLines(FileManager.USER_CALENDARS_FILE, lines, linkCount);
    }

    private int indexOf(String userId) {
        for (int i = 0; i < linkCount; i++) {
            if (userIds[i].equals(userId)) {
                return i;
            }
        }
        return -1;
    }

    public boolean isConnected(String userId) {
        return indexOf(userId) != -1;
    }

    /** "yyyy-MM-dd HH:mm:ss" of the last sync, or "". */
    public String getSyncedAt(String userId) {
        int idx = indexOf(userId);
        return idx == -1 ? "" : syncedAt[idx];
    }

    /** Only Google's own calendar addresses may be downloaded by the server. */
    public static String checkUrl(String url) throws InvalidInputException {
        String u = url == null ? "" : url.trim();
        boolean ok = u.startsWith(PREFIX) && u.endsWith(".ics") && u.length() <= 500;
        for (int i = 0; i < u.length() && ok; i++) {
            char c = u.charAt(i);
            ok = c > ' ' && c < 127 && c != '"' && c != '<' && c != '>' && c != '\\' && c != '#' && c != '?';
        }
        if (!ok) {
            throw new InvalidInputException("Paste the \"Secret address in iCal format\" from Google Calendar. It starts with "
                + PREFIX + " and ends with .ics");
        }
        return u;
    }

    /** Saves the address after it was read successfully once. Returns the number of events. */
    public int connect(User u, String url) throws InvalidInputException, CalendarSyncException, ArrayFullException {
        String address = checkUrl(url);
        int idx = indexOf(u.getId());
        if (idx == -1 && linkCount == MAX_LINKS) {
            throw new ArrayFullException("No more calendars can be connected (max " + MAX_LINKS + ").");
        }
        int n = store(u, download(address));
        if (idx == -1) {
            idx = linkCount;
            userIds[idx] = u.getId();
            linkCount++;
        }
        urls[idx] = address;
        syncedAt[idx] = TextUtil.now();
        save();
        return n;
    }

    public int sync(User u) throws NotFoundException, CalendarSyncException, ArrayFullException {
        int idx = indexOf(u.getId());
        if (idx == -1) {
            throw new NotFoundException("No Google Calendar is connected yet.");
        }
        int n = store(u, download(urls[idx]));
        idx = indexOf(u.getId());
        if (idx != -1) {
            syncedAt[idx] = TextUtil.now();
        }
        return n;
    }

    /** One-time import of an .ics file that was exported from Google Calendar. */
    public int importText(User u, String text) throws InvalidInputException, ArrayFullException {
        if (text == null || !text.contains("BEGIN:VCALENDAR")) {
            throw new InvalidInputException("This is not a calendar (.ics) file.");
        }
        return store(u, text);
    }

    /** Forgets the address and removes the copied events. */
    public void disconnect(String userId) {
        int idx = indexOf(userId);
        if (idx != -1) {
            for (int i = idx; i < linkCount - 1; i++) {
                userIds[i] = userIds[i + 1];
                urls[i] = urls[i + 1];
                syncedAt[i] = syncedAt[i + 1];
            }
            linkCount--;
            userIds[linkCount] = null;
            urls[linkCount] = null;
            syncedAt[linkCount] = null;
            save();
        }
        calendar.removeGoogle(userId);
    }

    private int store(User u, String text) throws ArrayFullException {
        LocalDate today = LocalDate.now();
        return calendar.replaceGoogle(u.getId(), new IcsReader(text, today.minusDays(30), today.plusDays(180)));
    }

    private static String download(String url) throws CalendarSyncException {
        try {
            HttpURLConnection con = (HttpURLConnection) URI.create(url).toURL().openConnection();
            con.setInstanceFollowRedirects(false);          // never leave calendar.google.com
            con.setConnectTimeout(10000);
            con.setReadTimeout(20000);
            int code = con.getResponseCode();
            if (code != 200) {
                throw new CalendarSyncException(code == 404 || code == 403
                    ? "Google did not accept this address. Copy the secret address again (it may have been reset)."
                    : "Google Calendar answered with an error (HTTP " + code + "). Please try again later.");
            }
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            byte[] chunk = new byte[8192];
            int n;
            try (InputStream in = con.getInputStream()) {
                while ((n = in.read(chunk)) != -1) {
                    buf.write(chunk, 0, n);
                    if (buf.size() > MAX_BYTES) {
                        throw new CalendarSyncException("This calendar is too big (max 8 MB).");
                    }
                }
            }
            String text = buf.toString(StandardCharsets.UTF_8);
            if (!text.contains("BEGIN:VCALENDAR")) {
                throw new CalendarSyncException("Google did not send a calendar. Copy the secret address again.");
            }
            return text;
        } catch (IOException | IllegalArgumentException e) {
            throw new CalendarSyncException("Cannot reach Google Calendar. Please check the internet.");
        }
    }
}
