import { Router, type IRouter } from "express";
import healthRouter from "./health";
import moodsRouter from "./moods";
import authRouter from "./auth";
import journalRouter from "./journal";
import matchingRouter from "./matching";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(moodsRouter);
router.use(journalRouter);
router.use(matchingRouter);

export default router;
