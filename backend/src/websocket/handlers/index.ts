import type { PrismaClient } from "@prisma/client";
import type { SessionService } from "../../services/SessionService.js";
import type { RoomService } from "../../services/RoomService.js";
import type { ParticipantService } from "../../services/ParticipantService.js";
import type { StatsService } from "../../services/StatsService.js";
import { TeacherHandlers } from "./teacherHandlers.js";
import { StudentHandlers } from "./studentHandlers.js";
import { SlideHandlers } from "./slideHandlers.js";
import { ResponseHandlers } from "./responseHandlers.js";

export class HandlersFactory {
  static createAllHandlers(
    prisma: PrismaClient,
    sessionService: SessionService,
    roomService: RoomService,
    participantService: ParticipantService,
    statsService: StatsService
  ) {
    return {
      teacherHandlers: new TeacherHandlers(
        prisma,
        roomService,
        participantService,
        statsService
      ),
      studentHandlers: new StudentHandlers(
        sessionService,
        roomService,
        participantService,
        prisma
      ),
      slideHandlers: new SlideHandlers(sessionService, roomService),
      responseHandlers: new ResponseHandlers(prisma, roomService, statsService),
    };
  }
}

export { TeacherHandlers, StudentHandlers, SlideHandlers, ResponseHandlers };
