import static com.pedropathing.api.Paths.*;
import com.pedropathing.api.Paths;

import com.pedropathing.api.PoseFactory;
import com.pedropathing.math.Pose;
import com.pedropathing.paths.Path;

public class Paths {

    private final PoseFactory poseFactory = PoseFactory.degrees();

    private final Pose start = poseFactory.of(56, 8, 90);
    private final Pose driveUp = poseFactory.of(56, 36, 90);
    private final Pose turnLeft = poseFactory.of(36, 36, 180);
    private final Pose driveBackStart = poseFactory.of(36, 36, 0);
    private final Pose driveBack = poseFactory.of(56, 8, 90);

    public Path driveUp() {
        return Paths.line(start, driveUp).constant(driveUp);
    }

    public Path turnLeft() {
        return Paths.line(driveUp, turnLeft).linear(driveUp, turnLeft);
    }

    public Path driveBack() {
        return Paths.line(driveBackStart, driveBack).linear(driveBackStart, driveBack);
    }
}
