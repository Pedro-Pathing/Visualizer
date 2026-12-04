import com.pedropathing.api.Paths.*
import com.pedropathing.api.Paths
import com.pedropathing.api.PoseFactory
import com.pedropathing.math.Pose
import com.pedropathing.paths.Path

class Paths {

    private val poseFactory = PoseFactory.degrees()

    private val start = poseFactory.of(56.0, 8.0, 90.0)
    private val driveUp = poseFactory.of(56.0, 36.0, 90.0)
    private val turnLeft = poseFactory.of(36.0, 36.0, 180.0)
    private val driveBackStart = poseFactory.of(36.0, 36.0, 0.0)
    private val driveBack = poseFactory.of(56.0, 8.0, 90.0)

    fun driveUp(): Path = Paths.line(start, driveUp).constant(driveUp)

    fun turnLeft(): Path = Paths.line(driveUp, turnLeft).linear(driveUp, turnLeft)

    fun driveBack(): Path = Paths.line(driveBackStart, driveBack).linear(driveBackStart, driveBack)
}
