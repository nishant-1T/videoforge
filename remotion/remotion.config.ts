import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer("angle");
Config.setCodec("h264");
Config.setConcurrency(4);
Config.setJpegQuality(80);
