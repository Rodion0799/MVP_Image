const path = require('path');
const rspack = require('@rspack/core');

module.exports = {
  entry: {
    main: './scripts/main.js',
    notfound: './scripts/main-404.js',
  },
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].[contenthash].js',
    publicPath: '/', // 404.html отдаётся с любых путей, относительные ссылки сломались бы
    clean: true,
  },
  module: {
    rules: [
      {
        test: /\.js$/,
        include: path.resolve(__dirname, 'scripts'),
        exclude: [
          path.resolve(__dirname, 'scripts/main.js'),
          path.resolve(__dirname, 'scripts/main-404.js'),
        ],
        use: [
          'script-loader',
          path.resolve(__dirname, 'global-loader.js'),
        ],
      },
      {
        test: /\.css$/,
        type: 'css',
      },
      {
        test: /\.(png|svg|jpg|jpeg|gif|webp|woff2?)$/i,
        type: 'asset/resource',
      },
    ],
  },
  plugins: [
    new rspack.HtmlRspackPlugin({
      template: './index.html',
      filename: 'index.html',
      chunks: ['main'],
    }),
    new rspack.HtmlRspackPlugin({
      template: './404.html',
      filename: '404.html',
      chunks: ['notfound'],
    }),
  ],
  devServer: {
    port: 3000,
    proxy: [
      {
        context: ['/api'],
        target: 'http://localhost:8080',
      },
    ],
  },
};