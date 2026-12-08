"""What the logs keep: never personal data a request carries.

Uvicorn's access log writes each request's path with its query string, and
query strings hold searches (a client's name, an email) and filters. The
path stays, the query string goes.
"""

import logging

ACCESS_LOGGER = "uvicorn.access"


class DropQueryString(logging.Filter):
    """Strip the query string from uvicorn's access lines, whose arguments
    are (client, method, path with query, HTTP version, status)."""

    def filter(self, record: logging.LogRecord) -> bool:
        args = record.args
        if isinstance(args, tuple) and len(args) >= 3 and isinstance(args[2], str):
            record.args = (*args[:2], args[2].split("?", 1)[0], *args[3:])
        return True


def keep_query_strings_out_of_logs() -> None:
    """Install the filter once (the app may start several times in a
    process: the tests do)."""
    logger = logging.getLogger(ACCESS_LOGGER)
    if not any(isinstance(f, DropQueryString) for f in logger.filters):
        logger.addFilter(DropQueryString())
