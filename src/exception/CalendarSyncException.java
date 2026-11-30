package exception;

/**
 * Thrown when Google Calendar cannot be read: no internet, a wrong or reset secret address, or a file that is too big.
 */
public class CalendarSyncException extends CampuslyException {

    public CalendarSyncException(String message) {
        super(message);
    }
}
