package org.firstinspires.ftc.teamcode;

import static com.pedropathing.api.Paths.*;
import com.pedropathing.api.Paths;

import com.pedropathing.api.PoseFactory;
import com.pedropathing.follower.Follower;
import com.pedropathing.math.Pose;
import com.pedropathing.paths.Path;
import com.pedropathing.ivy.Command;
import com.pedropathing.ivy.Scheduler;
import static com.pedropathing.ivy.Scheduler.schedule;
import static com.pedropathing.ivy.commands.Commands.*;
import static com.pedropathing.ivy.groups.Groups.sequential;
import static com.pedropathing.ivy.pedro.PedroCommands.follow;
import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;

@Autonomous(name = "AutoPath", group = "Autonomous")
public class AutoPath extends LinearOpMode {

    private Follower follower;

    private final PoseFactory poseFactory = PoseFactory.degrees();

    private final Pose start = poseFactory.of(56, 8, 90);
    private final Pose driveUp = poseFactory.of(56, 36, 90);
    private final Pose turnLeft = poseFactory.of(36, 36, 180);
    private final Pose driveBackStart = poseFactory.of(36, 36, 0);
    private final Pose driveBack = poseFactory.of(56, 8, 90);

    // Autonomous routine
    public Command autoRoutine() {
        return sequential(
            follow(follower, driveUp()),
            follow(follower, turnLeft()),
            follow(follower, driveBack())
        );
    }

    @Override
    public void runOpMode() {
        Scheduler.reset();
        follower = Constants.create(hardwareMap);
        follower.setPose(start);
        follower.update();

        waitForStart();
        schedule(autoRoutine());

        while (opModeIsActive()) {
            follower.update();
            Scheduler.execute();

            telemetry.addData("x", follower.pose().x());
            telemetry.addData("y", follower.pose().y());
            telemetry.addData("heading", follower.pose().heading());

            if (follower.currentPath() != null) {
                telemetry.addData("Current path distance remaining", follower.distanceToEndpoint());
                telemetry.addData("Path number", follower.pathIndex());
            }

            telemetry.update();
        }
    }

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
