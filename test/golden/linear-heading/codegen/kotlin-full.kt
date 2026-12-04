package org.firstinspires.ftc.teamcode

import com.pedropathing.api.Paths.*
import com.pedropathing.api.Paths
import com.pedropathing.api.PoseFactory
import com.pedropathing.follower.Follower
import com.pedropathing.math.Pose
import com.pedropathing.paths.Path
import com.pedropathing.ivy.Command
import com.pedropathing.ivy.Scheduler
import com.pedropathing.ivy.Scheduler.schedule
import com.pedropathing.ivy.commands.Commands.*
import com.pedropathing.ivy.groups.Groups.sequential
import com.pedropathing.ivy.pedro.PedroCommands.follow
import com.qualcomm.robotcore.eventloop.opmode.Autonomous
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode

@Autonomous(name = "AutoPath", group = "Autonomous")
class AutoPath : LinearOpMode() {

    private lateinit var follower: Follower

    private val poseFactory = PoseFactory.degrees()

    private val start = poseFactory.of(56.0, 8.0, 90.0)
    private val driveUp = poseFactory.of(56.0, 36.0, 90.0)
    private val turnLeft = poseFactory.of(36.0, 36.0, 180.0)
    private val driveBackStart = poseFactory.of(36.0, 36.0, 0.0)
    private val driveBack = poseFactory.of(56.0, 8.0, 90.0)

    // Autonomous routine
    fun autoRoutine(): Command = sequential(
            follow(follower, driveUp()),
            follow(follower, turnLeft()),
            follow(follower, driveBack())
    )

    override fun runOpMode() {
        Scheduler.reset()
        follower = Constants.create(hardwareMap)
        follower.setPose(start)
        follower.update()

        waitForStart()
        schedule(autoRoutine())

        while (opModeIsActive()) {
            follower.update()
            Scheduler.execute()

            telemetry.addData("x", follower.pose().x())
            telemetry.addData("y", follower.pose().y())
            telemetry.addData("heading", follower.pose().heading())

            if (follower.currentPath() != null) {
                telemetry.addData("Current path distance remaining", follower.distanceToEndpoint())
                telemetry.addData("Path number", follower.pathIndex())
            }

            telemetry.update()
        }
    }

    fun driveUp(): Path = Paths.line(start, driveUp).constant(driveUp)

    fun turnLeft(): Path = Paths.line(driveUp, turnLeft).linear(driveUp, turnLeft)

    fun driveBack(): Path = Paths.line(driveBackStart, driveBack).linear(driveBackStart, driveBack)
}
