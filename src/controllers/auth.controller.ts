import { RequestHandler } from "express";

export const googleRedirect: RequestHandler = (_req, res) => {
  res.json({
    test: "something",
  });
};
