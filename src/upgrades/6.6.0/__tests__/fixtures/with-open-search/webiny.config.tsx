import React from "react";
import { Infra } from "webiny/extensions";
import { Cognito } from "@webiny/cognito";

export const Extensions = () => {
  return (
    <>
      <Infra.Aws.DefaultRegion name={"eu-central-1"} />
      <Infra.OpenSearch enabled={true} />
      <Infra.Env.Is env={"dev"}>
        <Infra.OpenSearch enabled={false} />
      </Infra.Env.Is>
      {/* Encryption MUST always be configured for production environments. */}
      <Infra.Env.IsProd>
        <Infra.Encryption passphrase={process.env.WEBINY_ENCRYPTION_PASSPHRASE || ""} />
      </Infra.Env.IsProd>
      <Cognito />
    </>
  );
};
