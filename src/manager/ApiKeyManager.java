package manager;

import exception.ArrayFullException;
import exception.InvalidInputException;
import util.FileManager;
import util.TextUtil;

/**
 * The ILMU API key each user entered on the website (parallel arrays + counter).
 * user_keys.txt (project folder, git-ignored, never submit it): userId|key
 * A key is used only by Java. The page only ever sees its last 4 characters.
 */
public class ApiKeyManager {
    private static final int MAX_KEYS = 200;

    private String[] userIds = new String[MAX_KEYS];
    private String[] keys = new String[MAX_KEYS];
    private int keyCount = 0;

    public void load() {
        keyCount = 0;
        String[] lines = FileManager.readLines(FileManager.USER_KEYS_FILE);
        for (int i = 0; i < lines.length && keyCount < MAX_KEYS; i++) {
            String[] f = TextUtil.fields(lines[i]);
            if (f.length == 2) {
                userIds[keyCount] = f[0];
                keys[keyCount] = f[1];
                keyCount++;
            }
        }
    }

    private void save() {
        String[] lines = new String[keyCount];
        for (int i = 0; i < keyCount; i++) {
            lines[i] = TextUtil.join(userIds[i], keys[i]);
        }
        FileManager.writeLines(FileManager.USER_KEYS_FILE, lines, keyCount);
    }

    private int indexOf(String userId) {
        for (int i = 0; i < keyCount; i++) {
            if (userIds[i].equals(userId)) {
                return i;
            }
        }
        return -1;
    }

    /** Checks the format: starts with sk-, 12-200 letters, digits, '-', '_' or '.'. Returns the trimmed key. */
    public static String checkFormat(String key) throws InvalidInputException {
        String k = key == null ? "" : key.trim();
        boolean ok = k.startsWith("sk-") && k.length() >= 12 && k.length() <= 200;
        for (int i = 0; i < k.length() && ok; i++) {
            char c = k.charAt(i);
            ok = c >= 'a' && c <= 'z' || c >= 'A' && c <= 'Z' || c >= '0' && c <= '9' || c == '-' || c == '_' || c == '.';
        }
        if (!ok) {
            throw new InvalidInputException("An ILMU API key starts with sk- and has no spaces. Please copy it again.");
        }
        return k;
    }

    /** Saves or replaces this user's key. */
    public void set(String userId, String key) throws InvalidInputException, ArrayFullException {
        String k = checkFormat(key);
        int idx = indexOf(userId);
        if (idx == -1) {
            if (keyCount == MAX_KEYS) {
                throw new ArrayFullException("No more API keys can be saved (max " + MAX_KEYS + ").");
            }
            idx = keyCount;
            userIds[idx] = userId;
            keyCount++;
        }
        keys[idx] = k;
        save();
    }

    /** This user's key, or null. */
    public String get(String userId) {
        int idx = indexOf(userId);
        return idx == -1 ? null : keys[idx];
    }

    /** What the page may show: the last 4 characters, or "" if there is no key. */
    public String getLast4(String userId) {
        String k = get(userId);
        return k == null ? "" : k.substring(k.length() - 4);
    }

    /** Removes the key (shift left). */
    public void remove(String userId) {
        int idx = indexOf(userId);
        if (idx == -1) {
            return;
        }
        for (int i = idx; i < keyCount - 1; i++) {
            userIds[i] = userIds[i + 1];
            keys[i] = keys[i + 1];
        }
        keyCount--;
        userIds[keyCount] = null;
        keys[keyCount] = null;
        save();
    }
}
