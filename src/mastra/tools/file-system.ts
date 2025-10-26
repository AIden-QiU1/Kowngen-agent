import { getModel } from "@/lib/providers";
import { Agent } from "@mastra/core/agent";
import { createTool } from "@mastra/core/tools";
import path from "path";
import z from "zod";
import fs from "fs";
import mime from "mime-types";
import tree from "tree-node-cli";
import { glob } from "glob";

const DEFAULT_MAX_LINES_TEXT_FILE = 2000;
const MAX_LINE_LENGTH_TEXT_FILE = 2000;

export const Write = createTool({
  id: "Write",
  description: `Writes a file to the local filesystem.

Usage:

- This tool will overwrite the existing file if there is one at the provided path.
- If this is an existing file, you MUST use the Read tool first to read the file's contents. This tool will fail if you did not read the file first.
- ALWAYS prefer editing existing files in the codebase. NEVER write new files unless explicitly required.
- NEVER proactively create documentation files (\*.md) or README files. Only create documentation files if explicitly requested by the User.
- Only use emojis if the user explicitly requests it. Avoid writing emojis to files unless asked.`,
  inputSchema: z.object({
    file_path: z
      .string()
      .describe(
        "The absolute path to the file to write (must be absolute, not relative)"
      ),
    content: z.string().describe("The content to write to the file"),
  }),
  outputSchema: z.string(),
  execute: async ({ context: { file_path, content }, runtimeContext }) => {
    const workspace = runtimeContext.get("workspace");
    let filePath = file_path;

    if (!path.isAbsolute(filePath)) {
      if (workspace) {
        filePath = path.join(workspace, filePath);
      }
    }
    if (fs.existsSync(filePath)) {
      if (fileSystemManager.needReadFile(filePath)) {
        throw new Error(
          `File '${filePath}' has been modified since last read. Please use 'Read' tool to read the file first and then use 'Write' tool to overwrite the file.`
        );
      }
    }

    const dirPath = path.dirname(filePath);
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    await fs.promises.writeFile(filePath, content);

    fileSystemManager.updateFileModTime(filePath);

    return `The file was successfully written and saved in:\n${filePath}`;
  },
});

export const Read = createTool({
  id: "Read",
  description: `Reads a file from the local filesystem. You can access any file directly by using this tool.
Assume this tool is able to read all files on the machine. If the User provides a path to a file assume that path is valid. It is okay to read a file that does not exist; an error will be returned.

Usage:

- The file_path parameter must be an absolute path, not a relative path
- By default, it reads up to 2000 lines starting from the beginning of the file
- You can optionally specify a line offset and limit (especially handy for long files), but it's recommended to read the whole file by not providing these parameters
- Any lines longer than 2000 characters will be truncated
- Results are returned using cat -n format, with line numbers starting at 1
- You have the capability to call multiple tools in a single response. It is always better to speculatively read multiple files as a batch that are potentially useful.
- If you read a file that exists but has empty contents you will receive a system reminder warning in place of file contents.`,
  inputSchema: z.object({
    file_path: z.string().describe("The absolute path to the file to read"),
    offset: z
      .number()
      .optional()
      .describe(
        "The line number to start reading from. Only provide if the file is too large to read at once"
      ),
    limit: z
      .number()
      .optional()
      .describe(
        "The number of lines to read. Only provide if the file is too large to read at once."
      ),
  }),
  outputSchema: z.string(),
  execute: async ({
    context: { file_path, offset, limit },
    runtimeContext,
  }) => {
    if (offset !== undefined && offset < 0) {
      throw new Error("Offset must be a non-negative number");
    }
    if (limit !== undefined && limit <= 0) {
      throw new Error("Limit must be a positive number");
    }
    const filePath = file_path;
    if (!fs.existsSync(filePath)) {
      throw new Error("File not found");
    }
    const stats = await fs.promises.stat(filePath);
    if (stats.isDirectory()) {
      throw new Error(`Path is a directory, not a file: ${filePath}`);
    }

    const fileSizeInBytes = stats.size;
    // 20MB limit
    const maxFileSize = 20 * 1024 * 1024;

    if (fileSizeInBytes > maxFileSize) {
      throw new Error(
        `File size exceeds the 20MB limit: ${filePath} (${(
          fileSizeInBytes /
          (1024 * 1024)
        ).toFixed(2)}MB)`
      );
    }

    let content = "";

    const lookedUpMimeType = mime.lookup(filePath);
    const ext = path.extname(filePath).toLowerCase();
    content = fs.readFileSync(filePath).toString();
    const lines = content.split("\n");
    const originalLineCount = lines.length;
    const startLine = offset || 0;
    const effectiveLimit =
      limit === undefined
        ? DEFAULT_MAX_LINES_TEXT_FILE
        : Math.min(limit, DEFAULT_MAX_LINES_TEXT_FILE);
    // Ensure endLine does not exceed originalLineCount
    const endLine = Math.min(startLine + effectiveLimit, originalLineCount);
    // Ensure selectedLines doesn't try to slice beyond array bounds if startLine is too high
    const actualStartLine = Math.min(startLine, originalLineCount);
    const selectedLines = lines.slice(actualStartLine, endLine);

    if (startLine >= originalLineCount) {
      throw new Error(
        `Error: offset is out of range, offset: ${startLine}, originalLineCount: ${originalLineCount}`
      );
    }

    let linesWereTruncatedInLength = false;
    const formattedLines = selectedLines.map((line) => {
      if (line.length > MAX_LINE_LENGTH_TEXT_FILE) {
        linesWereTruncatedInLength = true;
        return `${line.substring(0, MAX_LINE_LENGTH_TEXT_FILE)}... [truncated]`;
      }
      return line;
    });

    const contentRangeTruncated = endLine < originalLineCount;
    const isTruncated = contentRangeTruncated || linesWereTruncatedInLength;

    let llmTextContent = "";
    if (contentRangeTruncated) {
      llmTextContent += `[File content truncated: showing lines ${
        actualStartLine + 1
      }-${endLine} of ${originalLineCount} total lines. Use offset/limit parameters to view more.]\n`;
    } else if (linesWereTruncatedInLength) {
      llmTextContent += `[File content partially truncated: some lines exceeded maximum length of ${MAX_LINE_LENGTH_TEXT_FILE} characters.]\n`;
    }

    llmTextContent += formattedLines
      .map(
        (line, index) =>
          `${(index + 1 + actualStartLine)
            .toString()
            .padStart(5, " ")}\t${line}`
      )
      .join("\n");

    fileSystemManager.updateFileModTime(filePath);
    return llmTextContent;
  },
});

export const LS = createTool({
  id: "LS",
  description: `Lists files and directories in a given path. The path parameter must be an absolute path, not a relative path. You can optionally provide an array of glob patterns to ignore with the ignore parameter. You should generally prefer the Glob and Grep tools, if you know which directories to search.`,
  inputSchema: z.object({
    path: z
      .string()
      .describe(
        "The absolute path to the directory to list (must be absolute, not relative)"
      ),
    ignore: z
      .array(z.string())
      .optional()
      .describe("List of glob patterns to ignore"),
    recursive: z.boolean().optional().default(false),
  }),
  outputSchema: z.string(),
  execute: async ({ context, runtimeContext }) => {
    let ignore = context.ignore || [];

    ignore.push("\\/node_modules\\/", "\\/\\.git\\/");

    ignore = [...new Set(ignore)];

    let treeOutput = tree(context.path, {
      maxDepth: context.recursive ? Number.POSITIVE_INFINITY : 1,
      exclude: ignore?.map((x) => new RegExp(x)) || [],
    });
    if (treeOutput.split("\n").length == 1) {
      return `${context.path} is a empty directory`;
    }

    treeOutput = treeOutput.split("\n").slice(1).join("\n");

    return `Directory listing for \n${context.path}\n${treeOutput}`;
  },
});

export const Edit = createTool({
  id: "Edit",
  description: `Performs exact string replacements in files.

Usage:

- You must use your \`Read\` tool at least once in the conversation before editing. This tool will error if you attempt an edit without reading the file.
- When editing text from Read tool output, ensure you preserve the exact indentation (tabs/spaces) as it appears AFTER the line number prefix. The line number prefix format is: spaces + line number + tab. Everything after that tab is the actual file content to match. Never include any part of the line number prefix in the old_string or new_string.
- ALWAYS prefer editing existing files in the codebase. NEVER write new files unless explicitly required.
- Only use emojis if the user explicitly requests it. Avoid adding emojis to files unless asked.
- The edit will FAIL if \`old_string\` is not unique in the file. Either provide a larger string with more surrounding context to make it unique or use \`replace_all\` to change every instance of \`old_string\`.
- Use \`replace_all\` for replacing and renaming strings across the file. This parameter is useful if you want to rename a variable for instance.`,
  inputSchema: z.object({
    file_path: z.string().describe("The absolute path to the file to modify"),
    old_string: z.string().describe("The text to replace"),
    new_string: z
      .string()
      .describe(
        "The text to replace it with (must be different from old_string)"
      ),
    replace_all: z
      .boolean()
      .default(false)
      .describe("Replace all occurences of old_string (default false)"),
  }),
  outputSchema: z.string(),
  execute: async ({ context, runtimeContext }) => {
    const { file_path, old_string, new_string, replace_all = false } = context;
    if (!fs.existsSync(file_path)) {
      throw new Error(`File ${file_path} does not exist.`);
    }

    if (fileSystemManager.needReadFile(file_path)) {
      throw new Error(
        `File '${file_path}' has been modified since last read. Please use 'Read' tool to read the file first and then do this again.`
      );
    }

    let content = "";

    if (fs.existsSync(file_path)) {
      content = fs.readFileSync(file_path, "utf-8").replaceAll(`\r\n`, `\n`);
    }
    // if (old_string === new_string)
    //   throw new Error('old_string and new_string are the same');

    const new_content = patchFile(file_path, content, [
      {
        old_string,
        new_string,
        replace_all,
      },
    ]);
    await fs.promises.writeFile(file_path, new_content);

    fileSystemManager.updateFileModTime(file_path);

    if (replace_all)
      return `The file ${file_path} has been updated. All occurrences of '${old_string}' were successfully replaced with '${new_string}'.`;

    const { snippet, startLine } = replaceSnippetWithContext(
      content || "",
      old_string,
      new_string
    );
    return `The file ${file_path} has been updated. Here's the result of running \`cat -n\` on a snippet of the edited file:
${formatCodeWithLineNumbers({ content: snippet, startLine })}`;
  },
});

export const MultiEdit = createTool({
  id: "MultiEdit",
  description: `This is a tool for making multiple edits to a single file in one operation. It is built on top of the Edit tool and allows you to perform multiple find-and-replace operations efficiently. Prefer this tool over the Edit tool when you need to make multiple edits to the same file.

Before using this tool:

1. Use the Read tool to understand the file's contents and context
2. Verify the directory path is correct

To make multiple file edits, provide the following:

1. file_path: The absolute path to the file to modify (must be absolute, not relative)
2. edits: An array of edit operations to perform, where each edit contains:

- old_string: The text to replace (must match the file contents exactly, including all whitespace and indentation)
- new_string: The edited text to replace the old_string
- replace_all: Replace all occurences of old_string. This parameter is optional and defaults to false.

IMPORTANT:

- All edits are applied in sequence, in the order they are provided
- Each edit operates on the result of the previous edit
- All edits must be valid for the operation to succeed - if any edit fails, none will be applied
- This tool is ideal when you need to make several changes to different parts of the same file
- For Jupyter notebooks (.ipynb files), use the NotebookEdit instead

CRITICAL REQUIREMENTS:

1. All edits follow the same requirements as the single Edit tool
2. The edits are atomic - either all succeed or none are applied
3. Plan your edits carefully to avoid conflicts between sequential operations

WARNING:

- The tool will fail if edits.old_string doesn't match the file contents exactly (including whitespace)
- The tool will fail if edits.old_string and edits.new_string are the same
- Since edits are applied in sequence, ensure that earlier edits don't affect the text that later edits are trying to find

When making edits:

- Ensure all edits result in idiomatic, correct code
- Do not leave the code in a broken state
- Always use absolute file paths (starting with /)
- Only use emojis if the user explicitly requests it. Avoid adding emojis to files unless asked.
- Use replace_all for replacing and renaming strings across the file. This parameter is useful if you want to rename a variable for instance.

If you want to create a new file, use:

- A new file path, including dir name if needed
- First edit: empty old_string and the new file's contents as new_string
- Subsequent edits: normal edit operations on the created content`,
  inputSchema: z.object({
    file_path: z.string().describe("The absolute path to the file to modify"),
    edits: z
      .array(
        z.object({
          old_string: z.string().describe("The text to replace"),
          new_string: z.string().describe("The text to replace it with"),
          replace_all: z
            .boolean()
            .optional()
            .default(false)
            .describe("Replace all occurences of old_string (default false)."),
        })
      )
      .min(1)
      .describe("Array of edit operations to perform sequentially on the file"),
  }),
  outputSchema: z.string(),
  execute: async ({ context, runtimeContext }) => {
    const { file_path, edits } = context;
    if (!fs.existsSync(file_path)) {
      throw new Error(`File ${file_path} does not exist.`);
    }

    if (!fs.existsSync(file_path)) {
      throw new Error(`File ${file_path} does not exist.`);
    }

    if (fileSystemManager.needReadFile(file_path)) {
      throw new Error(
        `File '${file_path}' has been modified since last read. Please use 'Read' tool to read the file first and then do this again.`
      );
    }

    let content = "";

    if (fs.existsSync(file_path)) {
      content = fs.readFileSync(file_path, "utf-8").replaceAll(`\r\n`, `\n`);
    }
    const new_content = patchFile(file_path, content, edits);

    fs.mkdirSync(path.dirname(file_path), { recursive: true });

    await fs.promises.writeFile(file_path, new_content);
    fileSystemManager.updateFileModTime(file_path);

    return `Applied ${edits.length} edit${
      edits.length === 1 ? "" : "s"
    } to ${file_path}:
${edits
  .map(
    (Z, D) =>
      `${D + 1}. Replaced "${Z.old_string.substring(0, 50)}${
        Z.old_string.length > 50 ? "..." : ""
      }" with "${Z.new_string.substring(0, 50)}${
        Z.new_string.length > 50 ? "..." : ""
      }"`
  )
  .join(`\n`)}`;
  },
});

export const Glob = createTool({
  id: "Glob",
  description: `- Fast file pattern matching tool that works with any codebase size
- Supports glob patterns like "**/\*.js" or "src/**/\*.ts"
- Returns matching file paths sorted by modification time
- Use this tool when you need to find files by name patterns
- When you are doing an open ended search that may require multiple rounds of globbing and grepping, use the Agent tool instead
- You have the capability to call multiple tools in a single response. It is always better to speculatively perform multiple searches as a batch that are potentially useful.`,
  inputSchema: z.object({
    pattern: z
      .string()
      .describe(
        "The glob pattern to match files against (e.g., '**/*.py', 'docs/*.md')."
      ),
    path: z
      .string()
      .optional()
      .describe(
        'The directory to search in. If not specified, the current working directory will be used. IMPORTANT: Omit this field to use the default directory. DO NOT enter "undefined" or "null" - simply omit it for the default behavior. Must be a valid directory path if provided.'
      ),
  }),
  outputSchema: z.string(),
  execute: async ({ context, runtimeContext }) => {
    const { pattern, path } = context;
    const entries = glob.sync(pattern, {
      cwd: path,
      nodir: true,
      stat: true,
      nocase: true,
      dot: true,
      ignore: ["**/node_modules/**", "**/.git/**"],
      follow: false,
    });
    if (entries.length === 0) {
      return `No files found`;
    }
    return entries.join("\n");
  },
});

// export const Grep = createTool({
//   id: "Grep",
//   description: `Searches for a regular expression pattern within the content of files in a specified directory (or current working directory). Can filter files by a glob pattern. Returns the lines containing matches, along with their file paths and line numbers.`,
//   inputSchema: z.object({
//     pattern: z
//       .string()
//       .describe(
//         "The glob pattern to match files against (e.g., '**/*.py', 'docs/*.md')."
//       ),
//     path: z
//       .string()
//       .optional()
//       .describe(
//         'The directory to search in. If not specified, the current working directory will be used. IMPORTANT: Omit this field to use the default directory. DO NOT enter "undefined" or "null" - simply omit it for the default behavior. Must be a valid directory path if provided.'
//       ),
//   }),
//   outputSchema: z.string(),
//   execute: async ({ context, runtimeContext }) => {
//     const { pattern, path } = context;
//     const entries = glob.sync(pattern, {
//       cwd: path,
//       nodir: true,
//       stat: true,
//       nocase: true,
//       dot: true,
//       ignore: ["**/node_modules/**", "**/.git/**"],
//       follow: false,
//     });
//     if (entries.length === 0) {
//       return `No files found`;
//     }
//     return entries.join("\n");
//   },
// });

export class FileSystemManager {
  fileModTimes: Record<string, number | null> = {};

  needReadFile(filePath: string) {
    const fileModTime = this.fileModTimes[filePath];

    if (!fs.existsSync(filePath)) {
      return false;
    }

    if (!fileModTime) {
      return true;
    }
    const fileStat = fs.statSync(filePath);
    const currentModTime = fileStat.mtime.getTime();
    return currentModTime !== fileModTime;
  }

  updateFileModTime(filePath: string) {
    const fileStat = fs.statSync(filePath);
    this.fileModTimes[filePath] = fileStat.mtime.getTime();
  }
}

export const fileSystemManager = new FileSystemManager();

const replaceSnippetWithContext = (
  text,
  oldString,
  newString,
  contextLines = 4
) => {
  // Calculate the line number where the oldString appears
  const lineNumber = (text.split(oldString)[0] ?? "").split(/\r?\n/).length - 1;

  // Replace the oldString with newString in the text
  const replacedText = safeReplace(text, oldString, newString).split(/\r?\n/);

  // Calculate the start and end lines for the context window
  const startLine = Math.max(0, lineNumber - contextLines);
  const endLine = lineNumber + contextLines + oldString.split(/\r?\n/).length;

  // Return the snippet with context and the starting line number
  return {
    snippet: replacedText.slice(startLine, endLine).join(`\n`),
    startLine: startLine + 1, // Converting to 1-based line numbering
  };
};

const formatCodeWithLineNumbers = ({
  content: codeContent,
  startLine: startingLine,
}) => {
  if (!codeContent) return "";

  return codeContent
    .split(/\r?\n/)
    .map((line, index) => {
      const lineNumber = index + startingLine;
      const lineNumberStr = String(lineNumber);

      // Format line number with padding if needed
      if (lineNumberStr.length >= 6) {
        return `${lineNumberStr}\t${line}`;
      }
      return `${lineNumberStr.padStart(6, " ")}\t${line}`;
    })
    .join("\n");
};

const safeReplace = (
  sourceString: string,
  searchValue: string,
  replaceValue: string,
  replaceAll = false
) => {
  const replacer = replaceAll
    ? (str: string, search: string, replace: string) =>
        str.replaceAll(search, () => replace)
    : (str: string, search: string, replace: string) =>
        str.replace(search, () => replace);

  if (replaceValue !== "") {
    return replacer(sourceString, searchValue, replaceValue);
  }

  return !searchValue.endsWith(`\n`) &&
    sourceString.includes(`${searchValue}\n`)
    ? replacer(sourceString, `${searchValue}\n`, replaceValue)
    : replacer(sourceString, searchValue, replaceValue);
};

const patchFile = (
  filePath: string,
  fileContents: string,
  edits: { old_string: string; new_string: string; replace_all: boolean }[]
) => {
  let contents = fileContents;
  const newContents: string[] = [];
  for (const edit of edits) {
    const oldString = edit.old_string.replace(/\n+$/, "");
    for (const newContent of newContents)
      if (oldString !== "" && newContent.includes(oldString))
        throw new Error(
          "Cannot edit file: old_string is a substring of a new_string from a previous edit."
        );
    const W = contents;
    contents =
      edit.old_string === ""
        ? edit.new_string
        : safeReplace(
            contents,
            edit.old_string,
            edit.new_string,
            edit.replace_all
          );

    if (contents === W && edit.old_string != edit.new_string)
      throw new Error("String not found in file. Failed to apply edit.");
    newContents.push(edit.new_string);
  }
  if (contents === fileContents)
    throw new Error(
      "Original and edited file match exactly. Failed to apply edit."
    );
  return contents;
};
