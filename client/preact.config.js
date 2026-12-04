import CopyWebpackPlugin from "copy-webpack-plugin";

export default function (config, env, helpers) {
  config.plugins.push(
    new CopyWebpackPlugin({
      patterns: [{ context: `${__dirname}/src/assets`, from: `*.*` }],
    })
  );
}
