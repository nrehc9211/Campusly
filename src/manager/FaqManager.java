package manager;

import exception.ArrayFullException;
import exception.InvalidInputException;
import exception.NoInfoFoundException;
import exception.NotFoundException;
import exception.UnauthorizedException;
import model.Admin;
import model.FaqEntry;
import model.User;
import util.FileManager;
import util.TextUtil;

/**
 * Campus FAQ entries (FaqEntry[] entries + int entryCount), loaded from campus_info.txt.
 * findBest() is the "retrieval" step of the campus assistant: Java finds the
 * best matching entries by keyword before the AI is asked anything.
 */
public class FaqManager {
    private static final int MAX_ENTRIES = 100;

    private FaqEntry[] entries = new FaqEntry[MAX_ENTRIES];
    private int entryCount = 0;

    public void load() {
        entryCount = 0;
        String[] lines = FileManager.readLines(FileManager.CAMPUS_INFO_FILE);
        for (int i = 0; i < lines.length; i++) {
            String[] f = TextUtil.fields(lines[i]);
            if (f.length < 2 || entryCount == MAX_ENTRIES) {
                continue;
            }
            entries[entryCount] = new FaqEntry(f[0], f[1]);
            entryCount++;
        }
    }

    public void save() {
        String[] lines = new String[entryCount];
        for (int i = 0; i < entryCount; i++) {
            lines[i] = entries[i].toFileLine();
        }
        FileManager.writeLines(FileManager.CAMPUS_INFO_FILE, lines, entryCount);
    }

    /**
     * Gives each entry a score (number of its keywords found in the question),
     * sorts the indexes by score with selection sort, and returns the top 'max'.
     * Throws NoInfoFoundException if no entry matches at all.
     */
    public FaqEntry[] findBest(String question, int max) throws NoInfoFoundException {
        int[] scores = new int[entryCount];
        int[] order = new int[entryCount];
        for (int i = 0; i < entryCount; i++) {
            scores[i] = entries[i].matchScore(question);
            order[i] = i;
        }
        for (int i = 0; i < entryCount - 1; i++) {
            int best = i;
            for (int j = i + 1; j < entryCount; j++) {
                if (scores[order[j]] > scores[order[best]]) {
                    best = j;
                }
            }
            int tmp = order[i];
            order[i] = order[best];
            order[best] = tmp;
        }
        int n = 0;
        while (n < max && n < entryCount && scores[order[n]] > 0) {
            n++;
        }
        if (n == 0) {
            throw new NoInfoFoundException("I don't have information on that. Please contact the Student Affairs office.");
        }
        FaqEntry[] result = new FaqEntry[n];
        for (int i = 0; i < n; i++) {
            result[i] = entries[order[i]];
        }
        return result;
    }

    public FaqEntry[] getAll() {
        FaqEntry[] copy = new FaqEntry[entryCount];
        for (int i = 0; i < entryCount; i++) {
            copy[i] = entries[i];
        }
        return copy;
    }

    private void requireAdmin(User u) throws UnauthorizedException {
        if (!(u instanceof Admin)) {
            throw new UnauthorizedException("Only the Admin can change the campus FAQ.");
        }
    }

    public FaqEntry add(User admin, String keywords, String answer)
            throws UnauthorizedException, InvalidInputException, ArrayFullException {
        requireAdmin(admin);
        String k = TextUtil.requireText("Keywords", keywords, 150);
        String a = TextUtil.requireText("Answer", answer, 1000);
        if (TextUtil.splitList(k).length == 0) {
            throw new InvalidInputException("Give at least one keyword, separated by commas.");
        }
        if (entryCount == MAX_ENTRIES) {
            throw new ArrayFullException("The FAQ is full (max " + MAX_ENTRIES + " entries).");
        }
        FaqEntry e = new FaqEntry(k, a);
        entries[entryCount] = e;
        entryCount++;
        save();
        return e;
    }

    /** number is 1-based, as shown on the screen. */
    public void delete(User admin, int number) throws UnauthorizedException, NotFoundException {
        requireAdmin(admin);
        if (number < 1 || number > entryCount) {
            throw new NotFoundException("There is no FAQ entry number " + number + ".");
        }
        for (int i = number - 1; i < entryCount - 1; i++) {
            entries[i] = entries[i + 1];
        }
        entries[entryCount - 1] = null;
        entryCount--;
        save();
    }

    public int getCount() {
        return entryCount;
    }
}
