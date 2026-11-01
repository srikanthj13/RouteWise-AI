from abc import ABC, abstractmethod

from app.schemas.route import RouteOption, RouteSearchRequest


class BaseRouteProvider(ABC):
    @abstractmethod
    async def search(self, query: RouteSearchRequest) -> list[RouteOption]:
        raise NotImplementedError
